# OpenSpace Finance (OpenSpace Ledger) — Proposal & First Defense Guide

**Presenter:** Pam Patriarch (`VUG/SEN/24/12478`)  
**Course:** SEN 381 — Blockchain Technology & Applications (Blockchain Elective)  
**Lecturer:** Dr. Valentine Chibueze  
**Presentation Deck:** [`OpenSpace_Proposal_Defense_Deck.pptx`](file:///c:/Users/user/Desktop/Blockchain/project/OpenSpace_Proposal_Defense_Deck.pptx)  
**Live Demo App:** [`index.html`](file:///c:/Users/user/Desktop/Blockchain/project/index.html)

---

## Opening (Slide 1)
> *"Good day Dr. Chibueze and panel members. My name is **Pam Patriarch** (`VUG/SEN/24/12478`), and I am presenting my proposal and first defense for **OpenSpace Finance (OpenSpace Ledger)**—a blockchain smart contract system for ethical, asset-backed SME financing. My presentation covers six sections: Introduction, Problem Statement, Aims & Objectives, Methodology, Results, and Conclusion."*

---

## Section 1: Introduction (Slides 2–3)

### Slide 2: Why Small Businesses Need Ethical Financing & What Murabaha Means
- **The SME Gap:** Small businesses need equipment (like solar systems or machinery) to grow, but cannot pay the full cost upfront. Normal bank loans charge high, changing interest rates that grow even bigger if a payment is late.
- **What Is Murabaha? (Simple Explanation):**
  - **Murabaha** is a **buy-and-resell agreement**, not an interest-bearing cash loan.
  - Instead of lending cash with interest, investors pool money to **buy the exact equipment** the business needs from a seller (vendor), and then **resell it to the business at cost plus one fixed, agreed profit**.
  - The business pays that fixed total back in equal instalments—with **zero interest** and **zero late-payment compounding**.

### Slide 3: How OpenSpace Ledger Brings Trust to Asset Financing
- OpenSpace Ledger moves the rules of a Murabaha deal into a blockchain smart contract ([`OpenSpaceMurabaha.sol`](file:///c:/Users/user/Desktop/Blockchain/project/OpenSpaceMurabaha.sol)) so no single person can alter terms or misuse funds:
  1. **Verified Users Only:** Only KYC-approved wallets can apply or invest.
  2. **Group Approval (2 of 3):** Three board members review each request; when 2 approve, the total price (cost + fixed profit) locks forever.
  3. **Seller Paid Directly:** Once investors fill the pool, the smart contract pays the equipment seller directly—never the borrower.

---

## Section 2: Problem Statement (Slides 4–5)

### Slide 4: Four Real-World Problems in Today's Platforms
1. **Borrowers Can Divert Cash:** If money goes into a borrower's bank account, investors cannot prove it bought the promised equipment.
2. **Private Databases Can Be Edited:** In normal SQL databases, an admin can silently change terms, profit rates, or balances with no audit trail.
3. **Slow, Manual Investor Payouts:** Calculating and sending fractional shares to multiple investors by hand causes delays and rounding errors.
4. **Late Fees Break Ethical Rules:** Conventional loan software automatically adds compounding late-payment interest when a deadline is missed.

### Slide 5: Why Blockchain Instead of a Normal Database or Standard DeFi?
- **Normal Databases:** Fast and cheap, but require blind trust because an admin can edit rows anytime.
- **Standard Crypto Lending (DeFi):** Permanent and transparent, but allows anonymous wallets and charges compounding interest.
- **OpenSpace Ledger:** Combines **verified KYC access** with **permanent on-chain rules**, **fixed zero-interest markup**, and **direct seller payouts**.

---

## Section 3: Aims & Objectives (Slide 6)

- **Main Aim:** To build and test **OpenSpace Ledger**—a transparent blockchain smart contract and web interface that lets verified small businesses apply for equipment financing, locks a fixed cost-plus profit after board approval, pays the equipment seller directly, and lets investors withdraw their exact share with zero interest.
- **Five Specific Objectives (Each Self-Explanatory):**
  1. **Block unverified users:** Only admin-approved (KYC) wallets can apply for deals or invest.
  2. **Require group approval:** At least 2 of 3 board members must sign before the total price locks permanently.
  3. **Prevent cash diversion:** When the pool reaches 100% of the equipment cost, the contract pays the seller directly.
  4. **Guarantee exact repayments & payouts:** The final instalment clears any rounding remainder, and each investor pulls their exact proportional share.
  5. **Handle defaults ethically & provide a live UI:** Overdue deals are flagged `Defaulted` after a grace period with 0% extra fees, alongside a live web dashboard.

---

## Section 4: Methodology (Slides 7–10)

### Slide 7: How the System Is Built (4 Connected Parts)
1. **Smart Contract ([`OpenSpaceMurabaha.sol`](file:///c:/Users/user/Desktop/Blockchain/project/OpenSpaceMurabaha.sol)):** Solidity `0.8.26` contract holding deal rules, approvals, escrow, and payouts using an ERC-20 digital Naira token (`osNGN`).
2. **Automated Testing ([`OpenSpaceMurabaha.test.js`](file:///c:/Users/user/Desktop/Blockchain/project/OpenSpaceMurabaha.test.js)):** Hardhat test suite + Slither static analysis to verify lifecycle flows and block attacks.
3. **Interactive Web Dashboard ([`index.html`](file:///c:/Users/user/Desktop/Blockchain/project/index.html)):** Role-based UI with `ethers.js` supporting both offline simulation and MetaMask wallets.
4. **Off-Chain Storage (Supabase):** Keeps heavy PDF invoices and private KYC ID documents off-chain to save gas and protect privacy, while anchoring the invoice hash on-chain.

### Slide 8: Who Does What (The 5 Roles)
- **Admin:** Whitelists KYC wallets (`setKyc`), but cannot approve deals or touch pooled money.
- **Board (3 Members):** Reviews deals; 2-of-3 signatures lock the deal total; can flag overdue defaults.
- **SME (Borrower):** Submits equipment requests and pays fixed instalments; never touches principal cash.
- **Investor:** Deposits tokens into approved deals and withdraws their proportional share (`claim()`).
- **Vendor (Seller):** Receives 100% of the equipment cost directly from the contract when funding completes.

### Slide 9: Step-by-Step Deal Lifecycle & Financial Rules
- **6 Deal States:** `Applied` → `Approved` → `Funded` → `Closed` (plus `Defaulted` and `Rejected`).
- **4 Financial Rules Coded On-Chain:**
  1. **Fixed Price Lock:** `total = cost + (cost × markupBps / 10000)` locked at 2nd board signature.
  2. **Zero Rounding Dust:** Regular instalments pay `total / installments`; the final payment pays `total - repaid` to clear any remainder.
  3. **Fair Pro-Rata Split:** Investors pull `((repaid × stake) / cost) - claimed`.
  4. **Grace Period Before Default:** Default can only be flagged after `due date + 7-day grace period`, with **0% penalty interest**.

### Slide 10: Security Safeguards
- **`nonReentrant` lock + Checks-Effects-Interactions:** Blocks reentrancy attacks during token transfers.
- **Pull-over-Push (`claim()`):** One broken investor wallet cannot freeze repayments for everyone else.
- **Double-Sign Guard (`signed[id][member]`):** One board member cannot sign twice to approve a deal alone.
- **Over-Funding Guard (`raised + amount <= cost`):** Prevents excess deposits into the pool.

---

## Section 5: Results (Slides 11–13)

### Slide 11: Working Smart Contract & 4 Automated Tests
- [`OpenSpaceMurabaha.sol`](file:///c:/Users/user/Desktop/Blockchain/project/OpenSpaceMurabaha.sol) compiles cleanly on Solidity `0.8.26` with a 50% maximum markup cap and full public event logging.
- [`OpenSpaceMurabaha.test.js`](file:///c:/Users/user/Desktop/Blockchain/project/OpenSpaceMurabaha.test.js) tests: (1) full happy-path lifecycle, (2) tamper/unauthorized reverts, (3) odd-number rounding clearance (`366 + 366 + 368 = 1100`), and (4) non-compounding default after grace.

### Slide 12: Real-Number Example (`₦2,000,000` Solar Equipment Deal)
- **Equipment Cost:** `₦2,000,000` | **Fixed Markup (10%):** `₦200,000` | **Locked Total:** `₦2,200,000` (`4 × ₦550,000`).
- **Vendor Paid Directly:** `₦2,000,000` sent straight to SolarEquip Ltd (`₦0` cash to SME).
- **Investor 1 (40% = `₦800,000`):** Receives `₦880,000` (`₦80,000` profit).
- **Investor 2 (60% = `₦1,200,000`):** Receives `₦1,320,000` (`₦120,000` profit).
- **Interest / Late Penalty:** `₦0`.

### Slide 13: Live Interactive Web Dashboard ([`index.html`](file:///c:/Users/user/Desktop/Blockchain/project/index.html))
- Features a **Role Switcher Bar**, **Live Deal Struct Inspector**, **Token Balance Ledger**, **EVM Event/Revert Log**, and **6-Step Demo Buttons** (`1. SME Apply` → `2. Board 2/3 Approve` → `3. Investors Fund` → `4. SME Repay` → `5. Investors Claim` → `6. Tamper Test`).

---

## Section 6: Conclusion (Slides 14–15)

### Slide 14: Achievements & Honest System Boundaries
- **Achievements:** Tamper-proof pricing, zero cash diversion, conflict-free pro-rata payouts, and true zero-interest ethical compliance.
- **Honest Limitations:**
  1. **Physical Delivery Needs Human Check:** The Board still verifies off-chain that the equipment was physically delivered.
  2. **Legal Ownership Transfers Off-Chain:** `Closed(id)` fires on-chain to trigger off-chain legal title transfer.
  3. **Prototype Stage:** Uses test token `osNGN`; real launch needs a security audit and Shariah board review.

### Slide 15: Next Steps & Closing Statement
- **Next Steps:** Connect automated oracles for KYC/delivery verification, complete a third-party security & Shariah audit, and deploy to a live EVM testnet with regulated stablecoin rails.
- **Closing:** *"OpenSpace Ledger proves that blockchain can make ethical, asset-backed SME financing transparent and trustworthy—enforcing rules with code instead of relying on private databases. Thank you, Dr. Chibueze; I welcome your questions."*
