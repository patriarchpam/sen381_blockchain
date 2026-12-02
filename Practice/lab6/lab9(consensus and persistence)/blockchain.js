// Import the sha256 library to generate cryptographic SHA-256 hashes for blocks
const sha256 = require('sha256');

// Read the current node's URL from the 3rd command-line argument (or fall back to localhost:<port>)
// Why: Each node in the decentralized network needs to know its own unique URL so it can identify itself
const currentNodeUrl = process.argv[3] || `http://localhost:${process.argv[2]}`;

// Import the uuid library to generate a unique identifier (transactionId) for every transaction
const uuid = require('uuid');

// Define the Blockchain class that represents our decentralized ledger data structure
class Blockchain {
    // The constructor runs automatically whenever a new Blockchain instance (veroin) is created
    constructor() {
        // Initialize an empty array to store all mined and verified blocks in the blockchain
        this.chain = [];

        // Initialize an empty array to hold unconfirmed transactions waiting to be mined into the next block
        this.pendingTransactions = [];

        // Create alias references for compatibility with both singular and plural naming
        this.pendingTransaction = this.pendingTransactions;
        this.newTransaction = this.pendingTransactions;

        // Assign this node's own URL so the blockchain instance knows which network node it belongs to
        this.currentNodeUrl = currentNodeUrl;

        // Initialize an empty array to store the URLs of all other peer nodes in the decentralized network
        this.networkNodes = [];

        // Create the Genesis Block (the very first block in the chain) with starter values (nonce: 100, previousHash: '0', hash: '0')
        this.createNewBlock(100, '0', '0');
    }
}

// Method to create a new block, clear pending transactions, and append the block to the chain
Blockchain.prototype.createNewBlock = function (nonce, previousBlockHash, hash) {
    // Construct a new block object containing all required block metadata and transactions
    const newBlock = {
        index: this.chain.length + 1,
        timestamp: Date.now(),
        transactions: this.pendingTransactions,
        nonce: nonce,
        hash: hash,
        previousBlockHash: previousBlockHash,
    };

    // Reset the pendingTransactions array to empty so new transactions can be collected for the next block
    this.pendingTransactions = [];
    this.pendingTransaction = this.pendingTransactions;
    this.newTransaction = this.pendingTransactions;

    // Push the newly created block onto the end of the blockchain array
    this.chain.push(newBlock);

    return newBlock;
};

// Method to retrieve the most recently added block at the tip of the blockchain
Blockchain.prototype.getLastBlock = function () {
    return this.chain[this.chain.length - 1];
};

// Method to create a new transaction object with a unique transactionId
Blockchain.prototype.createNewTransaction = function (amount, sender, recipient) {
    const newTransaction = {
        amount: amount,
        sender: sender,
        recipient: recipient,
        transactionId: uuid.v1().split('-').join('')
    };

    return newTransaction;
};

// Method to push a created transaction object into this node's pendingTransaction array
Blockchain.prototype.addTransactionToPendingTransaction = function (transactionObj) {
    this.pendingTransaction.push(transactionObj);
    return this.getLastBlock()['index'] + 1;
};

// Alias with plural 's'
Blockchain.prototype.addTransactionToPendingTransactions = Blockchain.prototype.addTransactionToPendingTransaction;

// Method to hash a block's data into a fixed-length 64-character SHA-256 hexadecimal string
Blockchain.prototype.hashBlock = function (previousBlockHash, currentBlockData, nonce) {
    const dataAsString = previousBlockHash + nonce.toString() + JSON.stringify(currentBlockData);
    const hash = sha256(dataAsString);
    return hash;
};

// Method to perform Proof of Work by repeatedly hashing until a hash starting with '0000' is found
Blockchain.prototype.proofOfWork = function (previousBlockHash, currentBlockData) {
    let nonce = 0;
    let hash = this.hashBlock(previousBlockHash, currentBlockData, nonce);

    while (hash.substring(0, 4) !== '0000') {
        nonce++;
        hash = this.hashBlock(previousBlockHash, currentBlockData, nonce);
    }

    return nonce;
};

// ============================================================================
// LAB 9: CHAIN VALIDATION (THE CONSENSUS / PERSISTENCY ALGORITHM)
// ============================================================================
// Method to verify whether an entire candidate blockchain is valid and untampered
Blockchain.prototype.chainIsValid = function (blockchain) {
    // Assume the chain is valid until any validation check fails
    let validChain = true;

    // Loop through every block starting at index 1 (skipping the Genesis Block at index 0)
    for (var i = 1; i < blockchain.length; i++) {
        const currentBlock = blockchain[i];
        const prevBlock = blockchain[i - 1];

        // Recompute the SHA-256 hash of currentBlock using its transactions, index, previous hash, and nonce
        const blockHash = this.hashBlock(
            prevBlock['hash'],
            { transactions: currentBlock['transactions'], index: currentBlock['index'] },
            currentBlock['nonce']
        );

        // Check 1 (Proof of Work): Does the recomputed hash start with '0000'?
        if (blockHash.substring(0, 4) !== '0000') {
            validChain = false;
        }

        // Check 2 (Chain Link): Does currentBlock's previousBlockHash match prevBlock's hash?
        if (currentBlock['previousBlockHash'] !== prevBlock['hash']) {
            validChain = false;
        }
    }

    // Check 3 (Genesis Block Integrity): Verify the Genesis Block has not been altered
    const genesisBlock = blockchain[0];
    const correctNonce = genesisBlock['nonce'] === 100;
    const correctPreviousBlockHash = genesisBlock['previousBlockHash'] === '0';
    const correctHash = genesisBlock['hash'] === '0';
    const correctTransactions = genesisBlock['transactions'].length === 0;

    if (!correctNonce || !correctPreviousBlockHash || !correctHash || !correctTransactions) {
        validChain = false;
    }

    // Return true only if every block, hash link, PoW, and Genesis Block passed validation
    return validChain;
};

// Export the Blockchain class so it can be imported in verinetworkNode.js and test.js
module.exports = Blockchain;
