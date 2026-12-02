# Week-Item 7 & Week-Item 8: Summary & Review Question Answers

Based on [Blockchain_Teaching_Text_week_items69.pdf](file:///c:/Users/user/Desktop/Blockchain/Practice/Blockchain_Teaching_Text_week_items69.pdf) (Pages 6–11) and your practical labs ([lab7](file:///c:/Users/user/Desktop/Blockchain/Practice/lab6/lab7(decentralized%20blockchain)/verinetworkNode.js) and [lab8](file:///c:/Users/user/Desktop/Blockchain/Practice/lab6/lab8(synchronizing%20the%20network)/verinetworkNode.js)).

---

## Week-Item 7: Building a Decentralized Network of Nodes

### Key Concepts Summary
- **Node:** A computer or software process participating in a blockchain network.
- **Node Types:**
  - **Full node:** Maintains blockchain data and independently verifies blocks and transactions according to network rules.
  - **Light node:** Stores limited blockchain information and relies on other nodes for additional data or verification assistance.
  - **Mining node:** Performs the computational operations required for mining in a Proof-of-Work network.
  - **Validator node:** Participates in proposing or validating blocks under the blockchain's consensus mechanism.
- **Peer-to-Peer (P2P) Network:** Participating computers (**peers**) communicate directly with one another rather than relying on a central server.

---

### Week-Item 7 Review Questions & Answers

#### 1. What is a blockchain node, and what functions may it perform?
A **blockchain node** is a computer or software process participating in a blockchain network. Depending on its configuration, it may perform any of the following functions:
- Store blockchain information and maintain a local copy of the blockchain.
- Receive and validate transactions.
- Receive and validate blocks.
- Communicate and exchange messages with other nodes.
- Perform mining or block validation (for mining/validator nodes).

#### 2. Explain the difference between centralized and decentralized network architectures.
- **Centralized architecture:** All clients (e.g., Computer A, B, C) connect to and depend on **one central server** that manages data and transactions. If that central server fails or becomes unavailable, the entire service stops working.
- **Decentralized architecture:** Responsibility is distributed among multiple participating **nodes** that communicate directly and maintain their own copies of the shared ledger. Because there is no single point of failure, the failure of one node does not necessarily stop the entire network.

#### 3. What is a Peer-to-Peer network?
A **Peer-to-Peer (P2P) network** is a network architecture in which participating computers (called **peers**) communicate directly with one another rather than relying exclusively on a central server. Each node can receive transactions or blocks from one peer and forward them to other peers so information spreads across the whole network.

#### 4. What is the function of a bootstrap node?
A **bootstrap node** assists a new participant in **discovering other network participants** when it first joins the network. Importantly, it only helps with initial peer discovery and **does not control the blockchain**.

#### 5. What is a mempool, and why might mempools differ between nodes?
- A **mempool** (memory pool) is a temporary collection of valid transactions that have been received by a node but have **not yet been included in an accepted block** (in your code, this is `pendingTransactions`).
- **Why they differ:** Because of network latency and propagation delays in a P2P network, transactions do not arrive at every node at the exact same time, so different nodes may temporarily hold different sets of pending transactions.

#### 6. Identify and explain four challenges associated with decentralized networks.
Any four of the six challenges from Section 7.6:
1. **Network latency:** Information takes time to travel between geographically distributed nodes, causing delays.
2. **Node failure:** A participating computer may crash or disconnect unexpectedly.
3. **Malicious participants:** Some nodes may intentionally distribute incorrect or fraudulent transactions/blocks (requiring every node to independently verify data).
4. **Duplicate messages:** Because peers forward messages to multiple other peers, the same transaction or block may be received more than once.
5. **Network partition:** Groups of nodes may temporarily lose communication with each other, splitting the network.
6. **Scalability:** Communication overhead and storage requirements increase as the network and blockchain grow.

---

## Week-Item 8: Synchronizing the Network

### Key Concepts Summary
- **Network Synchronization:** The process through which nodes exchange blockchain information and update their local copies to reflect the accepted network history.
- **Synchronization vs. Consensus:**
  - **Synchronization** handles *information distribution* (exchanging chain info, fetching missing blocks, updating local copies).
  - **Consensus** handles *agreement* (resolving competing valid chains/forks and deciding which chain is the accepted state).

---

### Week-Item 8 Review Questions & Answers

#### 1. What is blockchain synchronization?
**Blockchain synchronization** is the process through which nodes in a decentralized network exchange blockchain information, request and validate missing blocks, and update their local copies of the blockchain so all participating nodes converge on a consistent and valid transaction history.

#### 2. Why might two nodes have different blockchain copies?
- **Timing / propagation differences:** Nodes do not receive newly created blocks at the exact same time; one node may receive a block before another.
- **Offline / disconnected nodes:** A node that went offline temporarily will miss blocks mined while it was disconnected (e.g., Node C having Blocks 0–3 while Nodes A and B have Blocks 0–5).
- **Temporary forks:** Two miners may discover valid blocks at nearly the same time, causing different parts of the network to temporarily accept different branches.

#### 3. What is a blockchain fork, and how can one occur?
A **blockchain fork** occurs when **two or more competing versions (branches) of a blockchain** develop from the same parent block.
- **How it occurs:** For example, two miners may independently discover different valid blocks (e.g., `A3` and `B3` extending parent block `B2`) at approximately the same time. Different parts of the network initially accept different blocks, creating competing branches until consensus rules determine which valid branch becomes preferred and the other becomes stale.

#### 4. Explain how a disconnected node rejoins a blockchain network.
When a disconnected node rejoins the network, it follows these 6 steps:
1. **Discover peers:** It discovers available peer nodes in the network.
2. **Request state:** It requests information about their current blockchain state.
3. **Identify missing blocks:** It compares the remote state with its local copy to identify which blocks are missing.
4. **Retrieve blocks:** It downloads/retrieves the required missing block information.
5. **Validate blocks:** It independently validates the received blocks against the protocol rules.
6. **Apply chain-selection & update:** It applies the network's chain-selection rules and updates its local blockchain copy.

#### 5. Differentiate synchronization from consensus.
| Synchronization | Consensus |
| :--- | :--- |
| Exchanges blockchain information across nodes. | Establishes agreement on the accepted chain under protocol rules. |
| Helps nodes obtain missing blocks. | Resolves competing valid proposals or histories (forks). |
| Updates local blockchain copies. | Applies agreement and chain-selection rules. |
| Primarily concerns **information distribution**. | Primarily concerns **agreement and accepted state**. |

*Note:* A network can distribute blocks successfully (synchronization) while nodes still disagree on which competing chain is valid—so synchronization alone cannot replace consensus.

#### 6. Why is chain length alone insufficient for selecting the correct chain in every blockchain?
Because **the longest chain is not universally the correct chain**:
- A longer chain could contain invalid blocks or invalid transactions if it hasn't been validated.
- In Bitcoin-style Proof-of-Work systems, the preferred chain is the **valid chain with the greatest accumulated Proof of Work** (most computational work), not simply the highest block count. Comparing length alone is only a simplified classroom approximation.
