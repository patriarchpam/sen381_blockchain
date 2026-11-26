// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

/**
 * @title IERC20
 * @notice Minimal ERC-20 interface for settlement token transfers.
 */
interface IERC20 {
    function transfer(address to, uint256 amount) external returns (bool);
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
}

/**
 * @title OpenSpaceMurabaha
 * @notice Trustless, zero-emotion smart contract for ethical, asset-backed SME financing.
 * @dev Eliminates Admin and Voting Boards completely. The contract polices participants
 *      purely through capital locks, mathematical rules, and block timestamps:
 *      - No manual KYC/Board approvals: SME locks an upfront security deposit to open a deal.
 *      - Once you are in, you are in: terms and pooled funds are locked immutably.
 *      - Direct vendor disbursement when pool reaches 100% of asset cost.
 *      - Permissionless default trigger after due date + grace: forfeits SME deposit to investors
 *        and permanently blocks the defaulting wallet on-chain (0% compounding penalty interest).
 */
contract OpenSpaceMurabaha {
    enum Status {
        Open,       // Deal created with locked SME deposit; open for investor funding
        Funded,     // 100% funded; vendor paid directly; SME repaying instalments
        Closed,     // All instalments repaid; SME deposit refunded; off-chain title transfers
        Defaulted   // Overdue past grace period; SME deposit forfeited to investors
    }

    struct Deal {
        address sme;
        address vendor;
        uint256 cost;
        uint256 total;
        uint256 deposit;
        uint256 installments;
        uint256 interval;
        uint256 raised;
        uint256 repaid;
        uint256 paidCount;
        uint256 fundedAt;
        Status status;
        string assetRef;
    }

    IERC20 public immutable token;
    uint256 public immutable markupBps;    // Fixed Murabaha profit (e.g., 1000 = 10%, max 5000 = 50%)
    uint256 public immutable depositBps;   // Required SME upfront skin-in-the-game deposit (e.g., 1000 = 10%)
    uint256 public immutable grace;        // Grace period in seconds after due date

    uint256 public dealCount;
    bool private locked;

    mapping(address => bool) public blacklisted; // Automatically set on default; no admin override
    mapping(uint256 => Deal) public deals;
    mapping(uint256 => mapping(address => uint256)) public stake;
    mapping(uint256 => mapping(address => uint256)) public claimed;

    event DealCreated(
        uint256 indexed id,
        address indexed sme,
        address indexed vendor,
        uint256 cost,
        uint256 total,
        uint256 deposit,
        uint256 installments,
        uint256 interval,
        string assetRef
    );
    event Funded(uint256 indexed id, address indexed investor, uint256 amount, uint256 raised);
    event VendorDisbursed(uint256 indexed id, address indexed vendor, uint256 cost);
    event Repaid(uint256 indexed id, uint256 amount, uint256 repaid, uint256 paidCount);
    event Closed(uint256 indexed id, uint256 depositRefunded);
    event Claimed(uint256 indexed id, address indexed investor, uint256 amount);
    event Defaulted(uint256 indexed id, address indexed triggeredBy, uint256 depositSlashed);

    modifier nonReentrant() {
        require(!locked, "ReentrancyGuard: reentrant call");
        locked = true;
        _;
        locked = false;
    }

    /**
     * @param _token ERC20 settlement token address
     * @param _markupBps Fixed markup in basis points (e.g., 1000 = 10%, max 5000 = 50%)
     * @param _depositBps Required SME upfront security deposit in basis points (e.g., 1000 = 10%)
     * @param _grace Grace period in seconds after due date before anyone can trigger default
     */
    constructor(
        address _token,
        uint256 _markupBps,
        uint256 _depositBps,
        uint256 _grace
    ) {
        require(_token != address(0), "Invalid token");
        require(_markupBps <= 5000, "Markup exceeds 50% cap");
        require(_depositBps > 0 && _depositBps <= 5000, "Invalid deposit bps");

        token = IERC20(_token);
        markupBps = _markupBps;
        depositBps = _depositBps;
        grace = _grace;
    }

    /**
     * @notice SME creates a deal by locking an upfront security deposit.
     *         Terms lock immediately—no board vote or manual approval required.
     */
    function createDeal(
        address vendor,
        uint256 cost,
        uint256 installments,
        uint256 interval,
        string calldata assetRef
    ) external nonReentrant returns (uint256 id) {
        require(!blacklisted[msg.sender], "Wallet blacklisted from prior default");
        require(vendor != address(0) && vendor != msg.sender, "Invalid vendor");
        require(cost > 0, "Cost must be > 0");
        require(installments > 0, "Installments must be > 0");
        require(interval > 0, "Interval must be > 0");
        require(bytes(assetRef).length > 0, "Asset reference required");

        uint256 deposit = (cost * depositBps) / 10000;
        require(deposit > 0, "Deposit must be > 0");
        uint256 total = cost + ((cost * markupBps) / 10000);

        require(token.transferFrom(msg.sender, address(this), deposit), "Deposit lock failed");

        id = ++dealCount;
        deals[id] = Deal({
            sme: msg.sender,
            vendor: vendor,
            cost: cost,
            total: total,
            deposit: deposit,
            installments: installments,
            interval: interval,
            raised: 0,
            repaid: 0,
            paidCount: 0,
            fundedAt: 0,
            status: Status.Open,
            assetRef: assetRef
        });

        emit DealCreated(id, msg.sender, vendor, cost, total, deposit, installments, interval, assetRef);
    }

    /**
     * @notice Any wallet with settlement tokens can fund an Open deal.
     *         Once you are in, funds are locked in. At 100% of cost, vendor is paid directly.
     */
    function fund(uint256 id, uint256 amount) external nonReentrant {
        Deal storage d = deals[id];
        require(d.status == Status.Open, "Deal not open for funding");
        require(msg.sender != d.sme && msg.sender != d.vendor, "SME/Vendor cannot self-fund");
        require(amount > 0, "Amount must be > 0");
        require(d.raised + amount <= d.cost, "Exceeds asset cost");

        d.raised += amount;
        stake[id][msg.sender] += amount;

        require(token.transferFrom(msg.sender, address(this), amount), "Transfer failed");
        emit Funded(id, msg.sender, amount, d.raised);

        if (d.raised == d.cost) {
            d.status = Status.Funded;
            d.fundedAt = block.timestamp;
            require(token.transfer(d.vendor, d.cost), "Vendor payout failed");
            emit VendorDisbursed(id, d.vendor, d.cost);
        }
    }

    /**
     * @notice SME repays fixed instalments; final instalment clears any rounding remainder
     *         and automatically refunds the SME's locked security deposit.
     */
    function repay(uint256 id) external nonReentrant {
        Deal storage d = deals[id];
        require(msg.sender == d.sme, "Only deal SME");
        require(d.status == Status.Funded, "Deal not in Funded state");
        require(d.paidCount < d.installments, "All installments paid");

        uint256 amount;
        if (d.paidCount + 1 == d.installments) {
            amount = d.total - d.repaid;
        } else {
            amount = d.total / d.installments;
        }

        d.repaid += amount;
        d.paidCount += 1;

        require(token.transferFrom(msg.sender, address(this), amount), "Repay transfer failed");
        emit Repaid(id, amount, d.repaid, d.paidCount);

        if (d.repaid == d.total) {
            d.status = Status.Closed;
            uint256 depositToReturn = d.deposit;
            d.deposit = 0;
            require(token.transfer(d.sme, depositToReturn), "Deposit refund failed");
            emit Closed(id, depositToReturn);
        }
    }

    /**
     * @notice Investors pull their pro-rata share of repayments (and slashed deposit if defaulted).
     */
    function claim(uint256 id) external nonReentrant {
        Deal storage d = deals[id];
        uint256 userStake = stake[id][msg.sender];
        require(userStake > 0, "No stake in deal");

        uint256 totalEntitled = (d.repaid * userStake) / d.cost;
        uint256 alreadyClaimed = claimed[id][msg.sender];
        require(totalEntitled > alreadyClaimed, "Nothing to claim");

        uint256 payout = totalEntitled - alreadyClaimed;
        claimed[id][msg.sender] = totalEntitled;

        require(token.transfer(msg.sender, payout), "Claim transfer failed");
        emit Claimed(id, msg.sender, payout);
    }

    /**
     * @notice Permissionless default trigger: ANYONE can call once due date + grace expires.
     *         No board vote needed. Forfeits SME's locked deposit pro-rata to investors
     *         and permanently blacklists the SME wallet, with 0% compounding penalty interest.
     */
    function triggerDefault(uint256 id) external nonReentrant {
        Deal storage d = deals[id];
        require(d.status == Status.Funded, "Deal not active");
        uint256 nextDueDate = d.fundedAt + ((d.paidCount + 1) * d.interval);
        require(block.timestamp > nextDueDate + grace, "Grace period not expired");

        d.status = Status.Defaulted;
        blacklisted[d.sme] = true;

        uint256 slashed = d.deposit;
        d.deposit = 0;
        d.repaid += slashed; // Distributed pro-rata to investors via claim()

        emit Defaulted(id, msg.sender, slashed);
    }

    /**
     * @notice View remaining unpaid balance on a deal.
     */
    function outstanding(uint256 id) external view returns (uint256) {
        Deal storage d = deals[id];
        if (d.status == Status.Closed || d.status == Status.Defaulted) return 0;
        if (d.total <= d.repaid) return 0;
        return d.total - d.repaid;
    }
}
