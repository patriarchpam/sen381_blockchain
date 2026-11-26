# OpenSpace Finance (OpenSpace Ledger) — Plain-English Interface & System Guide

**Business-Block Name:** OpenSpace Finance (`openspace.finance` / OpenSpace Ledger)  
**Course:** SEN 381 — Blockchain Technology & Applications (Blockchain Elective)  
**Student:** Pam Patriarch (`VUG/SEN/24/12478`)  
**Lecturer:** Dr. Valentine Chibueze  
**Files:** [`index.html`](file:///c:/Users/user/Desktop/Blockchain/project/index.html), [`OpenSpaceMurabaha.sol`](file:///c:/Users/user/Desktop/Blockchain/project/OpenSpaceMurabaha.sol), [`OpenSpaceMurabaha.test.js`](file:///c:/Users/user/Desktop/Blockchain/project/OpenSpaceMurabaha.test.js)

---

## 1. What Is This Interface?

[`index.html`](file:///c:/Users/user/Desktop/Blockchain/project/index.html) is the live web dashboard for **OpenSpace Ledger**. It lets you—and your lecturer—see and test every rule of the [`OpenSpaceMurabaha.sol`](file:///c:/Users/user/Desktop/Blockchain/project/OpenSpaceMurabaha.sol) smart contract directly in a browser without needing command-line setup.

- **Offline Simulation Mode (Default):** Runs the exact smart contract rules, math, and security checks inside your browser so it always works reliably during your presentation.
- **Live Wallet Mode (`Connect MetaMask / EVM`):** Connects to MetaMask via `ethers.js` if you deploy the contract to a testnet.

---

## 2. Every Part of the Interface Explained (Top to Bottom)

### Part 1: The Top Green Header Bar
- **Left Side:** Shows the official **OpenSpace Finance logo**, the project name (**OpenSpace Ledger**), and a short description (*"A blockchain layer for ethical, asset-backed Murabaha SME financing"*).
- **Right Side:** Shows your academic details (**Business-Block:** OpenSpace Finance, **Course:** SEN 381, **Student:** Pam Patriarch `VUG/SEN/24/12478`, **Lecturer:** Dr. Valentine Chibueze).

---

### Part 2: The Active Wallet Role Bar & Contract Info Strip
Right under the header, you see two rows:
1. **Active Wallet Role Pills:** Lets you switch *who* is currently using the app:
   - **Admin:** Approves or removes KYC-verified wallets.
   - **SME (Borrower):** The small business applying for equipment and paying instalments.
   - **Board #1, #2, #3:** The three reviewers; at least **2 of 3** must approve a deal before funding opens.
   - **Investor 1 (40%) & Investor 2 (60%):** The funders who pool money for the equipment and later withdraw their profit share.
   - **Vendor (Asset Seller):** The equipment supplier who receives 100% of the equipment cost directly from the contract.
   - **Tamper / Non-KYC:** An unverified user used to prove that unauthorized actions are blocked.
2. **Contract Info Chips:** Displays the smart contract name (`OpenSpaceMurabaha.sol`), the fixed markup (`10%`), the approval rule (`2 of 3 Sigs`), the current simulated block number (`#104`), and the `Connect MetaMask / EVM` button.

---

### Part 3: Guided Deal Walkthrough Bar (Cream/Yellow Strip)
This bar gives you **6 numbered shortcut buttons** to walk through a complete `₦2,000,000` equipment deal step by step:
1. **`1. SME Apply (₦2M)`** — Submits a `₦2,000,000` equipment request over 4 instalments.
2. **`2. Board 2/3 Approve (Locks ₦2.2M)`** — Signs with Board #1 and Board #2, permanently locking the total at `₦2,200,000` (`₦2,000,000` cost + `10%` fixed profit).
3. **`3. Investors Fund (Auto-Pays Seller)`** — Investor 1 puts in `₦800,000` and Investor 2 puts in `₦1,200,000`. As soon as it hits `₦2,000,000`, the contract automatically sends `₦2,000,000` straight to the **Vendor**.
4. **`4. SME Repay Instalment (₦550k)`** — Pays one instalment (`₦550,000`). Click 4 times to finish all payments and close the deal.
5. **`5. Investors Claim Share`** — Investor 1 withdraws `₦880,000` (40%) and Investor 2 withdraws `₦1,320,000` (60%).
6. **`6. Test Unauthorized Access (Blocked!)`** — Tries an action as an unverified user and shows the red **EVM REVERT** block in the log.
- **`↺ Reset`:** Clears the deal back to the starting state so you can run the demo again.

---

### Part 4: Plain-English Guide & Deal Stage Tracker
- **📖 How to Read This Screen:** A collapsible quick-reference guide built directly into the page.
- **Deal Stage Tracker (6 Boxes):** Shows the current status of Deal #1:
  - **`Applied`** → Waiting for Board approval.
  - **`Approved`** → 2 of 3 Board members signed; total price is locked; open for investors.
  - **`Funded`** → 100% funded and Vendor has been paid; SME is now repaying instalments.
  - **`Closed`** → All instalments paid; legal ownership transfers to the SME off-chain.
  - **`Defaulted`** → Missed payment past the 7-day grace period; flagged with **0% penalty interest**.
  - **`Rejected`** → Turned down by the Board before funding.

---

### Part 5: The 3-Column Workspace

#### Left Column — Role Contract Controls
- **Active Wallet Banner:** Shows the name, wallet address, KYC status (`KYC Whitelisted` or `Not KYC Approved`), and `osNGN` token balance of the person you selected at the top.
- **Action Forms & Buttons:** Shows *only* the buttons that the selected role is allowed to use (for example, `applyForFinancing` and `repay` for the SME; `approve`, `reject`, and `markDefault` for Board members; `fund` and `claim` for Investors).

#### Center Column — Live Deal Summary & Off-Chain Records
1. **Three Summary Tiles:**
   - **Equipment Cost:** The original asset price (`₦2,000,000`).
   - **Locked Total Price:** Cost + 10% fixed profit (`₦2,200,000`), locked after 2/3 Board approval.
   - **Remaining Balance:** How much the SME still owes (`₦0` once closed).
2. **Two Progress Bars:**
   - **1. Investor Pool Funding:** Tracks money raised toward the `₦2,000,000` equipment cost.
   - **2. Business Repayment Progress:** Tracks instalments paid toward the `₦2,200,000` locked total.
3. **Deal Details Table:** Shows the Borrower and Seller addresses, Board signature count (`2 / 2`), instalment count (`4 / 4`), each investor's stake and claimed payout, and the due date + 7-day grace window.
4. **Off-Chain Records (Supabase & Legal Paperwork):** Explains what stays off the blockchain to save cost and protect privacy:
   - **Vendor Invoice & Hash:** PDF invoice stored in Supabase; its SHA-256 fingerprint (`INV-2026-SOLAR-01`) is saved on-chain.
   - **KYC & Corporate Registry:** Private ID checks stay in Supabase; only a simple `true/false` approval lives on-chain.
   - **Off-Chain Title Transfer:** Automatically updates from *"Held in Escrow"* to *"TRANSFERRED TO SME"* when the final payment fires the `Closed` event.

#### Right Column — Wallet Token Balances & Blockchain Activity Log
1. **Wallet Token Balances (`osNGN`):** Live list of every participant's token balance so you can watch `₦2,000,000` move from the Investors → Pool → Vendor, and `₦2,200,000` move from the SME → Pool → Investors.
2. **Blockchain Activity & Blocked Actions Log:** Records every successful transaction in green/gold and every blocked/unauthorized attempt in red (`EVM REVERT`), complete with block number and transaction hash.
