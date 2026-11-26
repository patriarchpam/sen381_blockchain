const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-network-helpers");

  describe("OpenSpaceMurabaha Trustless Money-Policed Lifecycle & Edge-Case Suite", function () {
    let token, murabaha;
    let deployer, sme, investor1, investor2, vendor, anyone;

    const MARKUP_BPS = 1000;  // 10% fixed markup
    const DEPOSIT_BPS = 1000; // 10% upfront SME security deposit
    const GRACE_PERIOD = 7 * 24 * 60 * 60; // 7 days in seconds
    const COST = ethers.parseUnits("2000000", 18);  // 2,000,000 NGN
    const TOTAL = ethers.parseUnits("2200000", 18); // 2,200,000 NGN
    const DEPOSIT = ethers.parseUnits("200000", 18); // 200,000 NGN locked upfront
    const INSTALLMENTS = 4;
    const INTERVAL = 30 * 24 * 60 * 60; // 30 days in seconds

    beforeEach(async function () {
      [deployer, sme, investor1, investor2, vendor, anyone] = await ethers.getSigners();

      const MockERC20 = await ethers.getContractFactory("MockERC20");
      token = await MockERC20.deploy("OpenSpace Naira", "osNGN");
      await token.waitDeployment();

      const OpenSpaceMurabaha = await ethers.getContractFactory("OpenSpaceMurabaha");
      murabaha = await OpenSpaceMurabaha.deploy(
        await token.getAddress(),
        MARKUP_BPS,
        DEPOSIT_BPS,
        GRACE_PERIOD
      );
      await murabaha.waitDeployment();

      await token.mint(investor1.address, ethers.parseUnits("5000000", 18));
      await token.mint(investor2.address, ethers.parseUnits("5000000", 18));
      await token.mint(sme.address, ethers.parseUnits("5000000", 18));

      const contractAddr = await murabaha.getAddress();
      await token.connect(investor1).approve(contractAddr, ethers.MaxUint256);
      await token.connect(investor2).approve(contractAddr, ethers.MaxUint256);
      await token.connect(sme).approve(contractAddr, ethers.MaxUint256);
    });

      it("1. Completes full trustless lifecycle: Upfront Deposit Lock -> Pool Fund -> Direct Vendor Payout -> 4 Instalments -> Deposit Refund -> Pro-Rata Claims", async function () {
        // 1. SME locks 10% deposit (200k) to create Deal #1 immediately (no board approval needed)
        const smeBefore = await token.balanceOf(sme.address);
        await expect(
        murabaha.connect(sme).createDeal(vendor.address, COST, INSTALLMENTS, INTERVAL, "INV-2026-SOLAR-01")
    ).to.emit(murabaha, "DealCreated");

      expect(smeBefore - (await token.balanceOf(sme.address))).to.equal(DEPOSIT);
      let deal = await murabaha.deals(1);
      expect(deal.status).to.equal(0); // Open
      expect(deal.total).to.equal(TOTAL);

      // 2. Investors Fund (40% = 800k, 60% = 1.2M) -> auto-pays Vendor 2M directly
      await murabaha.connect(investor1).fund(1, ethers.parseUnits("800000", 18));
      expect(await token.balanceOf(vendor.address)).to.equal(0);

      await expect(murabaha.connect(investor2).fund(1, ethers.parseUnits("1200000", 18)))
        .to.emit(murabaha, "VendorDisbursed")
        .withArgs(1, vendor.address, COST);
      expect(await token.balanceOf(vendor.address)).to.equal(COST);

      // 3. SME Repays 4 instalments of 550,000 NGN -> Closed + 200,000 NGN deposit refunded
      for (let i = 0; i < INSTALLMENTS; i++) {
        await murabaha.connect(sme).repay(1);
      }

      deal = await murabaha.deals(1);
      expect(deal.status).to.equal(2); // Closed
      expect(await murabaha.outstanding(1)).to.equal(0);

      // 4. Investors Claim Pro-Rata Payouts (880,000 and 1,320,000)
      const bal1Before = await token.balanceOf(investor1.address);
      await murabaha.connect(investor1).claim(1);
      expect((await token.balanceOf(investor1.address)) - bal1Before).to.equal(
        ethers.parseUnits("880000", 18)
      );

      const bal2Before = await token.balanceOf(investor2.address);
      await murabaha.connect(investor2).claim(1);
      expect((await token.balanceOf(investor2.address)) - bal2Before).to.equal(
        ethers.parseUnits("1320000", 18)
      );
    });

      it("2. Enforces capital & role policing: self-funding, over-funding, and non-SME repay revert", async function () {
        await murabaha.connect(sme).createDeal(vendor.address, COST, 4, INTERVAL, "REF");

        // SME cannot fund own deal
        await expect(murabaha.connect(sme).fund(1, ethers.parseUnits("1000", 18))).to.be.revertedWith(
          "SME/Vendor cannot self-fund"
        );

        // Over-funding reverts
          await expect(murabaha.connect(investor1).fund(1, COST + 1n)).to.be.revertedWith(
            "Exceeds asset cost"
          );

        await murabaha.connect(investor1).fund(1, COST);

        // Non-SME cannot call repay
        await expect(murabaha.connect(anyone).repay(1)).to.be.revertedWith("Only deal SME");
      });

        it("3. Clears integer division rounding remainder on final instalment", async function () {
          // Cost = 1000, Total = 1100, Installments = 3 -> 366, 366, and final 368
          await murabaha.connect(sme).createDeal(vendor.address, 1000n, 3, INTERVAL, "ROUND-REF");
          await murabaha.connect(investor1).fund(1, 1000n);

          await murabaha.connect(sme).repay(1);
          expect((await murabaha.deals(1)).repaid).to.equal(366n);

          await murabaha.connect(sme).repay(1);
          expect((await murabaha.deals(1)).repaid).to.equal(732n);

          await murabaha.connect(sme).repay(1);
          const deal = await murabaha.deals(1);
          expect(deal.repaid).to.equal(1100n);
          expect(deal.status).to.equal(2); // Closed
        });

          it("4. Permissionless default trigger: slashes SME deposit to investors & blacklists SME after grace period", async function () {
            await murabaha.connect(sme).createDeal(vendor.address, COST, 4, INTERVAL, "DEF-REF");
            await murabaha.connect(investor1).fund(1, COST);

              await expect(murabaha.connect(anyone).triggerDefault(1)).to.be.revertedWith(
                "Grace period not expired"
              );

            await time.increase(INTERVAL + GRACE_PERIOD + 10);

            // Anyone can trigger default—no board needed
            await expect(murabaha.connect(anyone).triggerDefault(1))
              .to.emit(murabaha, "Defaulted")
      .withArgs(1, anyone.address, DEPOSIT);

            const deal = await murabaha.deals(1);
            expect(deal.status).to.equal(3); // Defaulted
            expect(deal.total).to.equal(TOTAL); // Zero compounding penalty
            expect(await murabaha.blacklisted(sme.address)).to.equal(true);

            // Investor claims the slashed 200k deposit
            const invBefore = await token.balanceOf(investor1.address);
            await murabaha.connect(investor1).claim(1);
            expect((await token.balanceOf(investor1.address)) - invBefore).to.equal(DEPOSIT);

            // Blacklisted SME is permanently blocked from creating a new deal
            await expect(
              murabaha.connect(sme).createDeal(vendor.address, COST, 4, INTERVAL, "NEW-REF")
            ).to.be.revertedWith("Wallet blacklisted from prior default");
          });
        });
