// Import the Express framework to build our HTTP server and API endpoints
const express = require('express');
const app = express();

// Import body-parser middleware so our server can read JSON and form data sent in POST request bodies
const bodyParser = require('body-parser');

// Import fs & path for durable storage persistence (saving/loading the blockchain state to disk)
const fs = require('fs');
const path = require('path');

// Import our custom Blockchain class constructor from blockchain.js
const Blockchain = require('./blockchain');

// Import the uuid library to generate a unique random string for this node's wallet address
const uuid = require('uuid');

// Read the port number from the 2nd command-line argument (e.g., 3001, 3002, 3003, 3004, 3005)
const port = process.argv[2];

// Import request-promise so this node can make asynchronous HTTP requests to other nodes in the network
const rp = require('request-promise');

// Generate a unique wallet address for this node (removing dashes) to receive mining rewards
const nodeAddress = uuid.v1().split('-').join('');

// Instantiate a new Blockchain copy named 'veroin' for this specific network node
const veroin = new Blockchain();

// ============================================================================
// DURABLE STORAGE HELPER (Persists chain & pendingTransactions to disk)
// ============================================================================
const ledgerFilePath = path.join(__dirname, `ledger_${port || 'default'}.json`);

function loadLedgerFromDisk() {
    if (fs.existsSync(ledgerFilePath)) {
        try {
            const saved = JSON.parse(fs.readFileSync(ledgerFilePath, 'utf8'));
            if (Array.isArray(saved.chain) && veroin.chainIsValid(saved.chain)) {
                veroin.chain = saved.chain;
                veroin.pendingTransactions = saved.pendingTransactions || [];
                veroin.pendingTransaction = veroin.pendingTransactions;
                veroin.newTransaction = veroin.pendingTransactions;
                console.log(`Loaded valid persisted ledger from ${ledgerFilePath}`);
            }
        } catch (err) {
            console.error('Failed to load persisted ledger:', err.message);
        }
    }
}

function saveLedgerToDisk() {
    const snapshot = {
        chain: veroin.chain,
        pendingTransactions: veroin.pendingTransactions
    };
    fs.writeFileSync(ledgerFilePath, JSON.stringify(snapshot, null, 2), 'utf8');
}

// Load any previously saved valid blockchain on startup
loadLedgerFromDisk();

// Register bodyParser middleware
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: false }));

// Home route ('/'): simple health-check endpoint
app.get('/', function (req, res) {
    res.send('Hello Yeips');
});

// Endpoint 1 ('GET /blockchain'): fetches and returns the entire blockchain state stored on this node
app.get('/blockchain', function (req, res) {
    res.send(veroin);
});

// Endpoint 2 ('POST /transaction'): receives a transaction object from a broadcast and adds it to pendingTransactions
// create a new transaction
app.post('/transaction', function (req, res) {
    const newTransaction = req.body;
    const blockIndex = veroin.addTransactionToPendingTransactions(newTransaction);
    saveLedgerToDisk();
    res.json({ note: `Transaction will be added in block ${blockIndex}.` });
});

// Endpoint 3 ('POST /transaction/broadcast'): creates a new transaction on this node AND broadcasts it to all peer nodes
// broadcast transaction
app.post('/transaction/broadcast', function (req, res) {
    const newTransaction = veroin.createNewTransaction(
        req.body.amount,
        req.body.sender,
        req.body.recipient
    );
    veroin.addTransactionToPendingTransactions(newTransaction);
    saveLedgerToDisk();

    const requestPromises = [];
    veroin.networkNodes.forEach(networkNodeUrl => {
        const requestOptions = {
            uri: networkNodeUrl + '/transaction',
            method: 'POST',
            body: newTransaction,
            json: true
        };
        requestPromises.push(rp(requestOptions));
    });

    Promise.all(requestPromises)
        .then(data => {
            res.json({ note: 'Transaction created and broadcast successfully.' });
        });
});

// Endpoint 4 ('GET /mine'): mines a new block using Proof of Work, broadcasts it to all peers, and broadcasts the mining reward
// mine a block
app.get('/mine', function (req, res) {
    const lastBlock = veroin.getLastBlock();
    const previousBlockHash = lastBlock['hash'];
    const currentBlockData = {
        transactions: veroin.pendingTransactions,
        index: lastBlock['index'] + 1
    };
    const nonce = veroin.proofOfWork(previousBlockHash, currentBlockData);
    const blockHash = veroin.hashBlock(previousBlockHash, currentBlockData, nonce);
    const newBlock = veroin.createNewBlock(nonce, previousBlockHash, blockHash);
    saveLedgerToDisk();

    const requestPromises = [];
    veroin.networkNodes.forEach(networkNodeUrl => {
        const requestOptions = {
            uri: networkNodeUrl + '/receive-new-block',
            method: 'POST',
            body: { newBlock: newBlock },
            json: true
        };
        requestPromises.push(rp(requestOptions));
    });

    Promise.all(requestPromises)
        .then(data => {
            const requestOptions = {
                uri: veroin.currentNodeUrl + '/transaction/broadcast',
                method: 'POST',
                body: {
                    amount: 12.5,
                    sender: "00",
                    recipient: nodeAddress
                },
                json: true
            };
            return rp(requestOptions);
        })
        .then(data => {
            res.json({
                note: "New block mined & broadcast successfully",
                block: newBlock
            });
        });
});

// Endpoint 5 ('POST /receive-new-block'): receives a newly mined block broadcast by a peer node, validates it, and adds it
// receive new block
app.post('/receive-new-block', function (req, res) {
    const newBlock = req.body.newBlock;
    const lastBlock = veroin.getLastBlock();
    const correctHash = lastBlock.hash === newBlock.previousBlockHash;
    const correctIndex = lastBlock['index'] + 1 === newBlock['index'];

    if (correctHash && correctIndex) {
        veroin.chain.push(newBlock);
        veroin.pendingTransactions = [];
        veroin.pendingTransaction = veroin.pendingTransactions;
        veroin.newTransaction = veroin.pendingTransactions;
        saveLedgerToDisk();
        res.json({
            note: 'New block received and accepted.',
            newBlock: newBlock
        });
    } else {
        res.json({
            note: 'New block rejected.',
            newBlock: newBlock
        });
    }
});

// Endpoint 6 ('POST /register-and-broadcast-node'): registers a new node on this server AND broadcasts it to all peer nodes
app.post('/register-and-broadcast-node', function (req, res) {
    const newNodeUrl = req.body.newNodeUrl;
    if (veroin.networkNodes.indexOf(newNodeUrl) == -1) {
        veroin.networkNodes.push(newNodeUrl);
    }

    const regNodesPromises = [];
    veroin.networkNodes.forEach(networkNodeUrl => {
        const requestOptions = {
            uri: networkNodeUrl + '/register-node',
            method: 'POST',
            body: { newNodeUrl: newNodeUrl },
            json: true
        };
        regNodesPromises.push(rp(requestOptions));
    });

    Promise.all(regNodesPromises)
        .then(data => {
            const bulkRegisterOptions = {
                uri: newNodeUrl + '/register-nodes-bulk',
                method: 'POST',
                body: { allNetworkNodes: [...veroin.networkNodes, veroin.currentNodeUrl] },
                json: true
            };
            return rp(bulkRegisterOptions);
        })
        .then(data => {
            res.json({ note: 'New node registered with network successfully.' });
        });
});

// Endpoint 7 ('POST /register-node'): receives a broadcast from a peer and registers the new node locally
app.post('/register-node', function (req, res) {
    const newNodeUrl = req.body.newNodeUrl;
    const nodeNotAlreadyPresent = veroin.networkNodes.indexOf(newNodeUrl) == -1;
    const notCurrentNode = veroin.currentNodeUrl !== newNodeUrl;
    if (nodeNotAlreadyPresent && notCurrentNode) {
        veroin.networkNodes.push(newNodeUrl);
    }
    res.json({ note: 'New node registered successfully with node.' });
});

// Endpoint 8 ('POST /register-nodes-bulk'): registers all existing network nodes on the newly joined node at once
app.post('/register-nodes-bulk', function (req, res) {
    const allNetworkNodes = req.body.allNetworkNodes;
    allNetworkNodes.forEach(networkNodeUrl => {
        const nodeNotAlreadyPresent = veroin.networkNodes.indexOf(networkNodeUrl) == -1;
        const notCurrentNode = veroin.currentNodeUrl !== networkNodeUrl;
        if (nodeNotAlreadyPresent && notCurrentNode) {
            veroin.networkNodes.push(networkNodeUrl);
        }
    });
    res.json({ note: 'Bulk registration successful.' });
});

// ============================================================================
// LAB 9: CONSENSUS ENDPOINT ('GET /consensus') - Longest Valid Chain Rule
// ============================================================================
// Compares this node's chain against every peer in the network and replaces it
// if a longer, cryptographically valid chain is found
app.get('/consensus', function (req, res) {
    // 1. Fetch the full blockchain copy from every registered peer node
    const requestPromises = [];
    veroin.networkNodes.forEach(networkNodeUrl => {
        const requestOptions = {
            uri: networkNodeUrl + '/blockchain',
            method: 'GET',
            json: true
        };
        requestPromises.push(rp(requestOptions));
    });

    // 2. Wait for all peer blockchain responses
    Promise.all(requestPromises)
        .then(blockchains => {
            // Start by assuming our own chain is the longest
            const currentChainLength = veroin.chain.length;
            let maxChainLength = currentChainLength;
            let newLongestChain = null;
            let newPendingTransactions = null;

            // 3. Inspect each peer's blockchain to find any chain longer than ours
            blockchains.forEach(blockchain => {
                if (blockchain.chain.length > maxChainLength) {
                    maxChainLength = blockchain.chain.length;
                    newLongestChain = blockchain.chain;
                    newPendingTransactions = blockchain.pendingTransactions;
                }
            });

            // 4. Only replace our chain if a longer chain exists AND passes chainIsValid()
            if (!newLongestChain || (newLongestChain && !veroin.chainIsValid(newLongestChain))) {
                res.json({
                    note: 'Current chain has not been replaced.',
                    chain: veroin.chain
                });
            } else {
                // Replace local chain & pending transactions with the longer valid chain
                veroin.chain = newLongestChain;
                veroin.pendingTransactions = newPendingTransactions;
                veroin.pendingTransaction = veroin.pendingTransactions;
                veroin.newTransaction = veroin.pendingTransactions;
                saveLedgerToDisk();

                res.json({
                    note: 'This chain has been replaced.',
                    chain: veroin.chain
                });
            }
        });
});

// Start the Express HTTP server listening on the dynamic port passed via process.argv[2]
app.listen(port, function () {
    console.log(`Listening on port ${port}...`);
});
