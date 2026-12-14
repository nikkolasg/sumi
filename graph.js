/* Sumi: the content, as data.
   sections > concepts (the story, one screen at a time) > views (exact functions) > views (technical).
   A view (page) has: id, title, gist (its lead and its short definition), needs, body (paragraphs and
   objects {h}, {ul}, {ol}, {table:{head,rows}}, {formula}, {fig, cap}), fig, src.
   The reader cuts a view into screens: one screen for each section, each table and each figure.
   Text markup: [[id|words]] links to a view or a concept, `x` is code, a^20 is a power. */
(function () {
  var subjects = [
    { id: 'today', short: 'Today', title: 'The vote of today' },
    { id: 'goals', short: 'Goals', title: 'The goals' },
    { id: 'roles', short: 'Roles', title: 'The roles' },
    { id: 'setup', short: 'Setup', title: 'The round file' },
    { id: 'ballot', short: 'Ballot', title: 'The ballot' },
    { id: 'encryption', short: 'Encryption', title: 'The encryption of a vote' },
    { id: 'plugin', short: 'Right', title: 'The right to vote' },
    { id: 'cast', short: 'Cast', title: 'Casting' },
    { id: 'receipts', short: 'Receipts', title: 'Receipts on Zcash' },
    { id: 'close', short: 'Close', title: 'The close' },
    { id: 'count', short: 'Count', title: 'The count' },
    { id: 'result', short: 'Result', title: 'The result' },
    { id: 'trust', short: 'Trust', title: 'What we still trust' },
    { id: 'status', short: 'Status', title: 'Benchmarks and links' }
  ];

  var pages = [

  /* ================================================================ today */
  {
    id: 'today-2', subject: 'today', level: 2, short: 'weak points',
    title: 'The six weak points in detail',
    gist: 'One group holds every power over the vote of today, and no voter can check it. Each weak point below is one case of that.',
    needs: ['today-1'],
    body: [
      { h: 'One group holds every power: 1. a vote can be left out' },
      'The same group decides which votes enter and opens the result. It can leave a vote out, and no voter can prove it.',
      'The reason: the key holders are also the validators of the vote chain, a separate Cosmos-like chain. Two thirds of them decide which pieces of a vote enter.',
      'They can leave out the pieces of one option, or hold them back until the round ends. Nobody outside sees the gap.',
      { fig: 'voteChain', cap: 'Who decides what enters: the validators today, and a rule that each party reads from Zcash in Sumi.' },
      { h: 'One group holds every power: 2. no separation of duties' },
      'Whoever takes the votes also holds the key. So a few operators together can link a person to a vote, and it leaves no trace.',
      'The reason: the same ten organisations run the servers, the chain and the key. Each piece goes to 5 of the 10 servers, with the same identifiers for all pieces of one vote.',
      'So any 6 servers hold each piece of each voter. Seven operators together get the exact balance, the choice and the IP address.',
      { fig: 'oneGroup', cap: 'Today one group has three jobs. Sumi puts a wall between the voters and the keys.' },
      { h: '3. The vote is not private from the operators' },
      'A server learns how a person voted, with no key at all.',
      'The reason: the amount of a piece is encrypted, and the choice is not. Without a relay, the server also sees the IP address. A party that sees the choice can also filter by it.',
      { fig: 'openChoice', cap: 'What a carrier sees: a piece of a vote today, and a ballot of Sumi.' },
      { h: '4. Long-term identities, and no post-quantum cryptography' },
      'Each key holder needs a long-term identity: a key that it registers on the vote chain and keeps from round to round.',
      'The reason: the shares of each round key are stored on the chain, encrypted to these long-term keys. So whoever later gets seven long-term keys opens each past round.',
      'The system uses no post-quantum cryptography. The votes are ElGamal ciphertexts on an elliptic curve, and the vote chain keeps them.',
      'In Sumi a trustee keeps no long-term identity: it makes a new key for each round, and the encryption is post-quantum.',
      { h: '5. Nobody can check the authorization' },
      'Nobody can check who has the right to vote. One party computes the set of spent notes, and no second party computes it again.',
      'If a spent note is missing from the set, it can register again, and the same coins vote two times. An independent check of the NU7 poll found no missing value.',
      { fig: 'spentSet', cap: 'One computation that nobody repeats today. In Sumi each party computes the same root itself.' },
      { h: '6. Every round needs a joint key ceremony' },
      'A round cannot open until every key holder has taken part in a joint key ceremony. The key they make together opens any single vote if seven of them work together.',
      'The reason: for each round, the key holders run a distributed key generation together. Each one must send a contribution and then an acknowledgement on the vote chain.',
      'In Sumi, [[trustees|each trustee stays isolated]]: no ceremony, no trusted setup and no channel between trustees.',
      { h: 'What changes in Sumi' },
      { ul: [
        'The [[roles-1|roles are separate]]: the party that meets the voter holds no decryption key.',
        'Clerks write [[receipts-1|receipts on Zcash]], so a received ballot cannot quietly vanish.',
        'A [[ballot-1|ballot]] is sealed, so no carrier learns a choice.',
        'The [[encryption-1|encryption]] is post-quantum.',
        'Each party [[inputs|computes the inputs itself]].',
        'Each trustee [[trustees|stays isolated]]: it makes its own key for one round, alone, with no ceremony and no trusted setup.'
      ] }
    ]
  },

  /* ================================================================ goals */
  {
    id: 'goals-2', subject: 'goals', level: 2, short: 'requirements',
    title: 'The five goals in detail',
    gist: 'The new vote has five goals: censorship resistance, privacy, verifiability, post-quantum security and modularity. Each goal is a set of exact requirements, and a short list says what the design leaves out.',
    needs: ['goals-1'],
    body: [
      { h: 'Censorship resistant and decentralized' },
      'No single party decides which ballots count. The board gives one ordered list of ballots to all parties, and it meets four requirements.',
      { ul: [
        'Agreement. All parties agree on the [[close-1|final list]] and on its order.',
        'Availability. The data of each ballot of the final list is available.',
        'No censorship. No party can stop an honest voter or leave out its vote.',
        'Conclusion. A dishonest voter or a dishonest minority of the clerks cannot stop the vote.'
      ] },
      'A voter makes one ballot and gets a [[receipts-1|receipt]] as soon as a clerk writes its next batch root. A voter pays no fee, and the cost of a clerk does not grow with the number of voters.',
      { h: 'Private' },
      { ul: [
        'No party sees the choice or the weight of a [[ballot-1|ballot]]. This holds against the public and against fewer than T [[roles-1|trustees]].',
        'No party sees which questions a voter skipped.',
        'No trustee gets data from a wallet, and a clerk holds no key.',
        'The work of the wallet does not depend on the weight, so its timing shows no weight.'
      ] },
      { h: 'Verifiable' },
      { ul: [
        'Any party checks the validity of a ballot with public data only.',
        'Any party recomputes the final list from Zcash and the ballots.',
        'The result is correct even if all trustees are dishonest, because each total carries a decryption proof.',
        'Each check uses public data only, so no party is trusted for the count.'
      ] },
      { h: 'Post-quantum' },
      { ul: [
        'Each part of the encryption, the proofs and the count is post-quantum. Each value that it defines uses a hash that is not algebraic.',
        'Each record on Zcash carries a post-quantum signature. Only the authentication proof and the TLS check of the setup stay classical. [[goals-3|Post-quantum, part by part]] lists each part.'
      ] },
      { h: 'Modular' },
      { ul: [
        'The rest of the system reads only the anonymous tag and the hidden weight from the [[plugin-1|authentication module]].',
        'So a new rule for who may vote changes only that module: the ballot, the encryption, the board and the count stay the same.'
      ] },
      { h: 'What the design leaves out' },
      { ul: [
        'Secrecy against T trustees that collude.',
        'Protection against vote buying. A voter can show its secret values.',
        'A change of a ballot. The first valid ballot with a tag counts.',
        'A post-quantum authentication proof. Each authentication module states which of its parts are post-quantum.',
        'A ballot that enters against the will of a majority of the clerks.',
        'Secrecy of the time at which a clerk got a ballot.'
      ] }
    ],
    src: 'Draft 1, Requirements and Non-requirements. Draft 3, Requirements and Non-requirements.'
  },
  {
    id: 'goals-3', subject: 'goals', level: 3, short: 'PQ parts',
    title: 'Post-quantum, part by part',
    gist: 'Each part that protects a recorded vote is post-quantum. Only the proof of the right to vote and the TLS check of the setup are classical.',
    needs: ['goals-2'],
    wide: true,
    body: [
      { h: 'What must be post-quantum' },
      'Every ballot stays public after the round. A quantum computer opens curve encryption, so each part that protects a recorded vote uses a post-quantum method: the encryption, the proofs and the signatures on Zcash.',
      'Two parts are classical: the authentication proof, because the keys of Zcash notes are classical, and the TLS check of a trustee domain in the setup.',
      { h: 'Part by part' },
      { table: { head: ['Part of the design', 'Scheme', 'Why it is post-quantum'], rows: [
        ['The split of a vote', '[[encryption-2|Shamir secret sharing]]', 'It needs no assumption'],
        ['The encryption of a share', '[[encryption-3|Module LWE encryption]], a variant of ML-KEM', 'The lattice problem of ML-KEM'],
        ['The key signature of a trustee', '[[setup-3|The construction of ML-DSA]], with the round key', 'The lattice problem of ML-DSA'],
        ['The vote proof and the decryption proof', 'A proof system built from hashes', 'Only a hash function'],
        ['The hidden weight and the tag', 'One conventional hash', 'A conventional hash'],
        ['The records on Zcash', '[[receipts-2|Batch roots and certificates]], with a Bonsai signature', 'A hash-based signature'],
        ['The authentication proof', '[[plugin-3|One recursive proof]] over the notes of a key', 'Classical']
      ] } },
      { h: 'The two classical parts' },
      'A forged authentication proof needs a quantum computer during the round. It gives a false weight, and it reads no vote. The authentication proof becomes post-quantum when Zcash has a post-quantum shielded pool; only the authentication module changes then.',
      'A wallet checks the round file at the domain name of each trustee. The TLS key of a domain is classical, so a party that forges the TLS certificates of T trustees can give false keys.'
    ],
    fig: 'pqCover', cap: 'The four phases of a vote. Three are post-quantum now.',
    src: 'Talk slides "What the design is built from" and "Goal 1: post-quantum". Draft 1, Security and privacy considerations. Draft 5, section 5.4.'
  },

  /* ================================================================ roles */
  {
    id: 'roles-2', subject: 'roles', level: 2, short: 'duties',
    title: 'What each role does, exactly',
    gist: 'A party with too many duties has too much power. So each role has exact rules, and no role can do the job of another.',
    needs: ['roles-1'],
    body: [
      { h: 'What it is' },
      'Four roles run a round. The wallet makes and sends the ballot. Observers store, check and pass on ballots. Clerks are observers that also write records on Zcash. Trustees decrypt only sums, and meet no voter.',
      { h: 'The wallet' },
      { ul: [
        'It accepts the [[setup-1|round file]] before it makes a [[ballot-1|ballot]].',
        'It sends its ballot to at least one clerk and to at least one other observer, with different operators. It never sends a ballot to a trustee.',
        'It shows "sent" when one node confirmed that it stored the ballot, and "confirmed" when it found a [[receipts-1|receipt]] on Zcash.',
        'With no receipt in time, it sends the ballot again to other nodes. It can post an open entry, and it tells the voter.',
        'It shows the time of the [[close-1|close]]. It should hide its IP address, and it reads the result from two or more observers.'
      ] },
      { fig: 'wallet', cap: 'The states that a wallet shows, and what it does when no receipt comes.' },
      { h: 'The observer' },
      'During the round an observer follows the clerk logs and the open entries on Zcash. It fetches each ballot behind them, and checks it before it stores or passes it on.',
      'After the close it computes the final list and the result, and publishes the result. It reports a missing ballot and a batch root whose data it cannot get.',
      { fig: 'observer', cap: 'What an observer does with each ballot that it gets.' },
      { h: 'What an observer serves' },
      { table: { head: ['An observer serves', 'Answer'], rows: [
        ['Submit a ballot', 'Stored or refused, with the reason'],
        ['Get a ballot by its hash', 'The ballot'],
        ['Get the leaf list of a batch root', 'The list'],
        ['The private query of the authentication module', 'For coin holders: one path, by [[plugin-3|PIR]]'],
        ['Get the key set of the round', 'The N round keys with their key signatures'],
        ['Get the result of a question', 'The sums, their proofs and the totals']
      ] } },
      { h: 'Why an observer needs no trust' },
      'Observers are an open set: anyone runs one at any time, with no permission and no listing. So observers have no vote on which ballots count.',
      'An observer needs no trust. A party checks a ballot against its hash, and a result against its proofs. So one observer alone can only withhold data.',
      { h: 'The clerk' },
      'A clerk shows on Zcash which ballots live off chain: it writes a fingerprint of the ballots it holds, and it keeps them available to anyone. It does all that an observer does. It also writes batch roots during the round and one certificate after the close, from its transparent Zcash address. It pays the fee of each record.',
      'Clerks are a named, fixed set. The round file lists each clerk before the round opens, with a transparent Zcash address, a network address and its Bonsai key data.',
      'The list does not change during the round. So everyone knows N, the number of clerks, and counts the same majority.',
      { fig: 'clerk', cap: 'A clerk is an observer with one more ability: it writes records on Zcash.' },
      { h: 'The trustee' },
      { ul: [
        'It takes no ballot from a wallet, and it should refuse each incoming connection.',
        'It should read Zcash from its own node.',
        'It fetches the ballots from two or more observers with different operators, and it checks each one itself.',
        'It sends no message to a different trustee, and it makes no statement about which ballots count.'
      ] },
      'One choice is open: whether the operator of a trustee may also operate a clerk. One option forbids it.'
    ],
    src: 'Draft 3, sections 10 and 11, Conformance by role. Draft 4, section 3.'
  },

  /* ================================================================ setup */
  {
    id: 'setup-2', subject: 'setup', level: 2, short: 'fields',
    title: 'The round file: who writes it, and what it prevents',
    gist: 'The round file is the rule book of one round. Every party reads the same file, so every party votes and counts by the same rules.',
    needs: ['setup-1'],
    wide: true,
    body: [
      { h: 'What it is' },
      'The round file is one public file for one round. It says what the question is, when the round starts and ends, who the trustees and the clerks are, and which key each trustee uses.',
      { h: 'What it is for' },
      'A wallet encrypts its vote to the keys in this file. Each observer, clerk and trustee counts by the rules in this file. So all parties must hold the same file, and the keys in it must be the real keys of the trustees.',
      { h: 'How it is made' },
      { ol: [
        'The administrators write the first part: the questions, the dates, the names and the rules. They sign it and publish it.',
        'Each trustee reads that part, makes its own key, alone, and adds one block with its public key.',
        'The first part and the blocks of all trustees together are the round file.',
        'Each trustee checks the round file and publishes its fingerprint at its own web address. A wallet accepts the file only when every trustee has done so.'
      ] },
      { fig: 'roundFilePlay', cap: 'The administrators write the first part, each trustee adds its key, and each trustee confirms the result at its own address.' },
      { h: 'What this prevents' },
      { ul: [
        'A false key. Administrators that put their own key in the place of a trustee key can read votes. The trustee does not confirm such a file, so no wallet accepts it.',
        'Two files for one round. A trustee confirms one file only, so two groups of voters cannot get two different files.',
        'A copied key. Each trustee proves that it knows the secret key of its own public key.',
        'A wrong list of who may vote. Each trustee computes that list from its own Zcash node, and all blocks must agree.',
        'A rule that changes inside a round. A wallet or an observer refuses a file with an unknown rule.'
      ] },
      { h: 'In detail: the names and the trustee block' },
      'The first part is the static file. Its hash is `config_id`, which names the configuration. The hash of the whole round file is `round_id`. Each ballot and each record of the round carries `round_id`.',
      'A block holds `config_id`, the number of the trustee, its domain name, its public round key and a key signature. For coin holders it also holds the two snapshot roots that the trustee computed from its own Zcash node.',
      'The key signature is a signature over `config_id` and the number of the trustee, made with the round key. It proves that the trustee knows the secret key.',
      'A trustee confirms one `round_id` at most for one `config_id`. An observer also checks each key signature and computes the snapshot roots itself.',
      { h: 'In detail: the questions, the parties and the rules' },
      { table: { head: ['Field', 'Meaning', 'Value'], rows: [
        ['`proposals`', 'For each question: its identifier and its number of options', '2 to 8 options'],
        ['`trustees`, `n`, `f`', 'For each trustee its number and domain name. N trustees, of which f can be absent. T = N − f.', 'N = 3f + 1 gives T = 2f + 1'],
        ['`auth_plugin`, `w_max`', 'The [[plugin-1|authentication module]] and its parameters, and the largest sum of all weights', '`coinholder-1`'],
        ['`vote_protocol`, `circuit_keys`', 'The suite (the hash, the encryption, the proof system, the log version), and the digest of each circuit key', ''],
        ['`clerks`', 'For each clerk: a transparent Zcash address, a network address and its Bonsai key data', '5 clerks, from 3 to 64']
      ] } },
      { h: 'In detail: the heights and the timing' },
      'The block counts assume Zcash blocks of 25 seconds, so 24 blocks are about 10 minutes.',
      { table: { head: ['Field', 'Meaning', 'Value'], rows: [
        ['`open_height`, `close_height`', 'The Zcash heights of the start and the end of the round', ''],
        ['`round_address`', 'The Zcash address for the [[receipts-1|open entries]]', ''],
        ['`batch_size`, `posting_window`', 'A clerk writes a batch root after this number of new ballots, or after this time if it holds at least one new ballot', '1 ballot; 24 blocks'],
        ['`close_delay`, `cert_window`', 'Blocks after the close height, and blocks of the [[close-1|certificate]] window', '24 blocks; 48 blocks'],
        ['`confirmations`', 'Blocks above a record before it counts', '24 blocks'],
        ['`snapshot_height`, `snapshot_block_hash`', 'The snapshot of the coinholder module', '100 blocks below the tip']
      ] } }
    ],
    src: 'Draft 1, sections 1, 2 and 4. Draft 3, sections 2 and 3. Draft 5, section 1.'
  },
  {
    id: 'setup-3', subject: 'setup', level: 3, short: 'key signature',
    title: 'The key signature and the checks of the setup',
    gist: 'A dishonest trustee could build its key from the keys of the others. So each trustee signs the round with its round key, and each check of the setup stops one attack.',
    needs: ['setup-2', 'encryption-1'],
    body: [
      { h: 'What it is' },
      'The key signature is a signature that a trustee makes with its own round key, over the configuration and its number. It proves that the trustee knows the secret part of the key that it published.',
      'It stops one attack on the shared encryption, below. Each other check of the setup stops one more attack, in the table at the end.',
      { h: 'The attack without the key signature' },
      'A dishonest trustee makes no key of its own. It builds its key as a combination of T − 1 other round keys.',
      'One random value encrypts the shares of all trustees in a ballot. The same combination of the encrypted shares then cancels the mask. What stays is the vote with a small noise, so that trustee reads each vote alone.',
      'One random value for all trustees keeps the ballot small. So the design needs a defence.',
      { h: 'The defence' },
      'The key signature proves possession. Only a party that knows small s_i and e_i with t_i = A·s_i + e_i can make it. A combined key has no such secret that somebody knows.',
      'The signature uses the construction of ML-DSA, Fiat-Shamir with aborts, on the ring and the modulus of Sumi. It does not use the proof system. Each observer checks it.',
      { h: 'What each check gives' },
      { table: { head: ['Check', 'It stops', 'Its assumption'], rows: [
        ['The signatures of the administrators', 'False trustee keys from a different party', 'A post-quantum signature, and honest administrators at their threshold'],
        ['The N confirmations at the domains', 'False keys from the administrators, and two round files for one static file', 'The TLS certificate of each domain, classical today'],
        ['The key signature', 'A key built from the keys of the others', 'The signature scheme']
      ] } },
      'So dishonest administrators that can also forge T TLS certificates can give false keys.',
      { h: 'Values that wait for a review' },
      { ul: [
        'The parameters of the key signature for this ring and modulus.',
        'A written argument that it stops the attack. A signature of this type proves knowledge of a weaker secret than s_i itself.',
        'A check that one key can sign one time and then decrypt.',
        'A confirmation that a party can pass on, and a post-quantum TLS certificate for a domain.'
      ] }
    ],
    fig: 'keySig', cap: 'A key that is built from other keys has no known secret, so it cannot sign.',
    src: 'Draft 1, section 4, Security and privacy considerations, open issues 10 to 12. Draft 3, section 2.4 and open issue 16. Draft 4, Security and privacy considerations.'
  },

  /* ================================================================ ballot */
  {
    id: 'ballot-2', subject: 'ballot', level: 2, short: 'format',
    title: 'The ballot: format, construction and validity',
    gist: 'A ballot that needs a trusted checker gives power to that checker. So a ballot is valid by its own public data alone.',
    needs: ['ballot-1'],
    body: [
      { h: 'What it is' },
      'A ballot is one message that holds a whole vote: the right to vote, the encrypted vote and two proofs. A voter makes one ballot for each round, for all questions.',
      'A ballot needs no trusted checker: it is valid by its own public data alone.',
      { h: 'How a wallet makes it' },
      { ol: [
        'Select 32 new random bytes, and hash them with the weight. The result is the hidden weight.',
        'Make the [[plugin-2|authentication proof]]. It outputs the anonymous tag and the hidden weight.',
        'For each question, split the vote into shares, one for each trustee.',
        'Encrypt all shares with one random value: one shared part, and one part for each trustee ([[encryption-2|the encoding]]).',
        'Make the vote proof.'
      ] },
      { fig: 'ballotBuildPlay', cap: 'The wallet builds the ballot alone, in five steps, with new random values.' },
      { h: 'How anyone checks it' },
      'A ballot is valid if three conditions hold. Each check uses public data only, and no other ballot.',
      { ul: [
        'Its encoding and its round are correct.',
        'Its authentication part is valid with the anonymous tag and the hidden weight of the ballot.',
        'The vote proof is valid with the hidden weight, the trustee keys and the encrypted shares.'
      ] },
      'The rule of the tag is a rule of the counted list: take each valid ballot in order, and leave out a ballot with the tag of an earlier one.',
      { fig: 'tag', cap: 'Two ballots with the same tag. Only the first one in the list counts.' },
      { h: 'What the hidden weight prevents' },
      'The hidden weight does not show the weight, because the random bytes are secret. The hidden weights of two rounds have no link, because the random bytes are new. It opens to one weight only, because the hash resists collisions.',
      'The authentication proof outputs the tag and the hidden weight from the same secret values. So the hidden weight holds the weight of the right that gives the tag. The vote proof reads the hidden weight and nothing of the authentication module.',
      { h: 'Why a copied proof fails' },
      'Both proofs are zero knowledge: each shows that its statement is true, and nothing more. A party that copies the authentication proof of a different voter cannot open the hidden weight, so it cannot make a vote proof. A copy of the full ballot is the same ballot, with the same vote.',
      { fig: 'binding', cap: 'Three attempts. Select one and see which checks pass.' },
      { h: 'In detail: the parts and their sizes' },
      'A ballot has no signature, no hash commitment and no blind. The ZIPs fix one byte encoding for each part.',
      { table: { head: ['Part', 'Content', 'Size'], rows: [
        ['The round', 'The identifier of the round', '32 bytes'],
        ['The anonymous tag', 'The tag from the authentication proof', '32 bytes for coin holders'],
        ['The hidden weight', 'A commitment that hides the voter\'s weight', '32 bytes'],
        ['The authentication part', 'The authentication proof and its public data', 'About 114 kB, measured'],
        ['The shared part', 'One part of the encryption for all trustees', 'About 12 kB'],
        ['The trustee parts', 'One part for each trustee', 'About 100 bytes for each trustee and question'],
        ['The vote proof', 'The proof that the encrypted vote is valid', 'About 87 kB, measured']
      ] } }
    ],
    src: 'Draft 1, sections 5.1, 6, 8, 9 and 10, Rationale. Experiment report, section 6.3.'
  },
  {
    id: 'ballot-3', subject: 'ballot', level: 3, short: 'vote proof',
    title: 'The vote statement and the check of products',
    gist: 'The vote proof shows in zero knowledge five conditions on the secret values of the ballot. Its costly part is a set of polynomial products, checked at one random point.',
    needs: ['ballot-2', 'encryption-2'],
    body: [
      { h: 'The public and the secret values' },
      'Here c is the hidden weight, u the shared part of the encryption and x_i the part of trustee i. Public inputs: `round_id`, `key_set_hash`, c, u and x_1 to x_N. The prover knows w, `secret`, a choice for each question, the polynomials of the shares and the random values of the encryption.',
      { h: 'The five conditions' },
      { ol: [
        'c = H(w, secret).',
        'For each question with a choice: the option is in range, and the constant term of its polynomial is w mod p_j. All other constant terms are 0.',
        'For each skipped question: each constant term is 0.',
        'Each polynomial has a degree of at most T − 1, and x_i holds its values at i.',
        'The random values of the encryption are small, and u and each x_i are computed correctly with the keys of the key set.'
      ] },
      { h: 'What the statement gives' },
      'The statement reads no tag, so it is the same for each authentication module. The proof covers the encryption itself, so the validity of a ballot is one public check.',
      'The proof must be zero knowledge: it shows that the conditions hold, and nothing more. It must be non-malleable: nobody can change it into a different valid proof.',
      { h: 'The check of products' },
      'Condition 5 holds products of ring elements. Each is a product of two polynomials, reduced by X^256 + 1.',
      { formula: 'a(z)·b(z) = p(z) + (z^256 + 1)·q(z)' },
      'a and b are the factors, p is the claimed product and q is what the reduction removes. Two different polynomials agree at a random point with a very small probability only.',
      { h: 'Why one point is enough' },
      'The point z comes from a hash of the secret values, so the prover fixes them first. A full product has 65,536 small products. The check at one point has about 1,000 steps and one hash.',
      'A false identity is a polynomial of degree at most 510. With 8 + N identities and 2^128 queries, the error is below 2^-112. A proof system can also give the point.'
    ],
    fig: 'productCheck', live: true, cap: 'Two different polynomials of degree 3 over a field of 97 numbers agree at 3 points only. Pick random points.',
    src: 'Draft 1, section 7. Talk slides "The vote proof in detail" and "How a proof shows a product of polynomials". Experiment report, section 8.'
  },

  /* ================================================================ encryption */
  {
    id: 'encryption-2', subject: 'encryption', level: 2, short: 'encoding',
    title: 'Shares and ciphertexts: the encoding',
    gist: 'A trustee that decrypts part of one vote learns something about it. So the vote is split into shares, the shares are encrypted, and only sums of shares are ever decrypted.',
    needs: ['encryption-1'],
    body: [
      { h: 'What it is' },
      'The encoding turns one vote into numbers that the trustees can add while they are encrypted. It has three steps: split, pack and encrypt. Then anyone adds the ballots.',
      { h: 'How it works' },
      { ol: [
        'Split. For each question and option, the wallet splits its weight, or zero, into one share for each trustee.',
        'Pack. The shares of one trustee for all questions go into one message of numbers.',
        'Encrypt. One shared part serves all trustees, and one small part goes to each trustee.',
        'Add. Anyone adds the encrypted ballots, number by number. The sum of the encryptions is the encryption of the sum.'
      ] },
      { fig: 'encodePlay', cap: 'One vote becomes shares, then one encrypted part for each trustee, then sums.' },
      { h: 'What it prevents' },
      'A trustee never decrypts a share of one ballot: it decrypts only the sum of all ballots. Fewer than the threshold of shares fit every possible vote, so a small group of trustees learns nothing.',
      'A skipped question holds an encrypted zero. So nobody sees which questions a voter skipped.',
      { h: 'In detail: the shares' },
      'A share is the value of a random polynomial at the number of the trustee. The constant term of the polynomial is the vote. The degree is one below the threshold, so the threshold of shares fixes the polynomial.',
      'The numbers are taken modulo two small primes of about 14 bits. Their product is larger than the largest total weight, so a total never wraps around.',
      { fig: 'shamir', cap: 'Set the weight and the option. The value of each curve at zero is the vote.' },
      { h: 'In detail: the message' },
      'A question with 8 options gives 16 numbers: one for each option and each prime. One ciphertext carries 16 such questions. All ballots of a round use the same layout, because the count adds them number by number.',
      'Each number is scaled up before the encryption, so that the noise of the encryption stays far below it. The sum of two encoded messages is the encoding of their sum, because each prime divides the modulus.',
      { h: 'In detail: the sizes' },
      'Each ballot carries one shared part for each ciphertext and one small part for each trustee. [[encryption-3|Module LWE and the parameters]] gives the formulas.',
      { table: { head: ['Part', 'Size'], rows: [
        ['The shared part, one for each ciphertext', '2,048 coefficients, about 12 kB'],
        ['The part of each trustee', '16 coefficients of 6 bytes, about 100 bytes']
      ] } }
    ],
    src: 'Draft 1, sections 1, 3 and 6. Experiment report, section 6.3.'
  },
  {
    id: 'encryption-3', subject: 'encryption', level: 3, short: 'module LWE',
    title: 'Module LWE and the parameters',
    gist: 'The encryption is a module LWE encryption, the problem behind ML-KEM, with a larger modulus so that many ciphertexts can add.',
    needs: ['encryption-2'],
    wide: true,
    body: [
      { h: 'What it is' },
      'The encryption of Sumi is module LWE, the hard lattice problem behind ML-KEM, the post-quantum standard. It changes ML-KEM in two ways: many ciphertexts add up, and one ciphertext serves N trustees.',
      { h: 'The scheme' },
      'Trustee i selects small vectors s_i and e_i. Its round key is:',
      { formula: 't_i = A·s_i + e_i' },
      'A is a public matrix of k × k ring elements, derived from `config_id`. The wallet selects small r and e_1, and a small e_2,i for each trustee:',
      { formula: 'u = Aᵀ·r + e_1          x_i = t_iᵀ·r + e_2,i + Encode(μ_i)' },
      'Trustee i computes x_i − s_iᵀ·u. What stays is Encode(μ_i) plus a small noise, so it rounds to μ_i.',
      { fig: 'lwePlay', cap: 'Key, encryption, decryption: the noise stays small, so rounding gives the message.' },
      { h: 'Compared with ML-KEM' },
      { table: { head: ['', 'ML-KEM-768', 'Sumi'], rows: [
        ['Modulus', '3,329 (12 bits)', 'About 2^48'],
        ['Dimension', '768', '2,048'],
        ['Ciphertexts that add', 'None', 'Up to 2^20 in one total'],
        ['Receivers of one ciphertext', 'One', 'N trustees, with one shared u']
      ] } },
      { h: 'Why these changes' },
      'The hash steps of ML-KEM protect against chosen ciphertexts. Here the vote proof gives that protection. A larger modulus is necessary, because the noise of a slice adds.',
      'With ring elements, a proof checks a product at one point in linear time. A plain matrix makes that cost quadratic.',
      { h: 'The parameters' },
      { table: { head: ['Parameter', 'Value', 'Why'], rows: [
        ['Ring', 'Polynomials modulo X^256 + 1, rank 8', 'A dimension of 2,048 for a modulus of 48 bits'],
        ['Modulus q', 'About 2^48', 'The noise of 2^20 ballots stays below half of the scale factor'],
        ['Small values', '−1, 0 or 1', 'Small noise and cheap range checks'],
        ['Share moduli', 'Two primes of about 14 bits', 'The largest total weight has 28 bits'],
        ['Slice', '2^20 ballots', 'One decryption for each slice'],
        ['Unit of weight', '0.125 ZEC', 'The largest total is 168 million units']
      ] } },
      'One fallback exists if the encryption costs too much inside the proof: a hash commitment for each share with a small encryption.'
    ],
    src: 'Draft 1, sections 1, 3, 4 and 6, Rationale, open issues 1 and 8. Talk slides "Module LWE here and in ML-KEM" and "The parameters of the design".'
  },

  /* ================================================================ authentication module */
  {
    id: 'plugin-2', subject: 'plugin', level: 2, short: 'interface',
    title: 'The authentication interface and the coinholder module',
    gist: 'A separate registration step makes the voter wait and links two messages in time. So the right to vote is proven inside the ballot, and the rest of the system reads only two values.',
    needs: ['plugin-1'],
    body: [
      { h: 'Two proofs, one ballot' },
      { ul: [
        'The authentication proof shows that the voter may vote. It gives two public values: the anonymous tag and the hidden weight.',
        'The anonymous tag comes from the secret that authenticates the voter and from the round. One right to vote gives one tag in a round. So a voter counts once, and nobody can link two rounds.',
        'The hidden weight is a commitment that hides the voter\'s weight: a hash of the weight and of a new random secret.',
      ] },
      { h: 'How the two proofs are bound' },
      { ul: [
        'The vote proof shows that the voter can open the hidden weight, and that the encrypted vote uses that weight. It reads no tag, and it knows nothing of the authentication secret.',
        'So the hidden weight binds the two proofs. The module can change, and the vote proof, the encryption, the board and the count stay the same.'
      ] },
      { fig: 'binding', cap: 'The hidden weight binds the two proofs. Select an attempt.' },
      { h: 'What a module specifies' },
      { ul: [
        'The statement of its proof, with the anonymous tag and the hidden weight as its public values.',
        'The rule of its tag: one counted ballot for each tag in a round.',
        'Its parameters, which the [[setup-1|round file]] carries.',
        'The largest possible sum of all weights in a round.'
      ] },
      'The tag has no free random value: the same secret and the same round always give the same tag. One proof computes the tag and the hidden weight from the same secret values.',
      { h: 'What a module promises' },
      { ul: [
        'One right to vote gives at most one tag in a round, and the hidden weight holds its correct weight.',
        'Without the secret of the right, nobody can link the public values of two rounds.',
        'Without that secret, nobody can link a public value of a ballot to the right.',
        'Its part of a ballot holds no value that is the same in two rounds.',
        'Only the hidden weight depends on the weight, and it does not show it.',
        'The module states which of its proofs and keys are post-quantum.'
      ] },
      { h: 'Two modules' },
      { table: { head: ['Module', 'The secret', 'The weight'], rows: [
        ['Coin holders', 'The nullifier key of the Zcash notes', 'The value of the notes'],
        ['Persons', 'For example a proof of an account on a forum, or of a passport', 'One for each person']
      ] } },
      { h: 'The coinholder module' },
      'A coin holder shows that it owned unspent Zcash notes at the snapshot, the block height that the round file names. The proof shows the total value of these notes and hides the notes.',
      'The weight is that total value, counted in units of 0.125 ZEC. A coin holder with less than one unit has no vote.',
      'The anonymous tag comes from the nullifier key of the notes. All notes of one wallet key share that key, so they give one tag. A coin holder counts once, whatever the number of notes.',
      'One proof covers any number of notes, and its size stays the same. So the ballot does not show how many notes the voter has.'
    ],
  },
  {
    id: 'plugin-3', subject: 'plugin', level: 3, short: 'recursion',
    title: 'The coinholder proof: statements and recursion',
    gist: 'A separate proof for each note shows how many notes a wallet has. So one recursive proof covers all notes with a fixed size; the price is about 2.2 seconds for each further note on a laptop.',
    needs: ['plugin-2'],
    body: [
      { h: 'The names' },
      'In this view, nk is the nullifier key of the wallet, w is the weight, and c is the hidden weight. `round_id` names the round. `nc_root` is the root of the tree of note commitments at the snapshot, and `nf_root` the root of the tree of spent nullifiers.',
      { ul: [
        'Identifier: `coinholder-1`.',
        'Unit of weight: 12,500,000 zatoshis, 0.125 ZEC.',
        'Largest sum of all weights: 168,000,000 units.',
        'Ballot part: `auth`, the spend authorization, and `proof`, the authentication proof.'
      ] },
      { h: 'The statements' },
      { ol: [
        'The two viewing keys come from ak, nk and rivk by the Orchard key derivation.',
        'The prover has the spend authority of these keys.',
        '`tag = H(nk, round_id)`.',
        'For each note: its commitment is in the tree with root `nc_root`.',
        'Its address comes from one of the two viewing keys.',
        'Its nullifier comes from nk, and it is not in the set with root `nf_root`.',
        'Its nullifier is larger than the one of the note before.',
        'w is the sum of the values divided by the unit, rounded down, and w is 1 or more.',
        'c = H(w, secret).'
      ] },
      { h: 'Why each note counts once' },
      'A note belongs to one nk, one nk gives one tag in a round, and statement 7 refuses a repeated note. So each note counts at most one time.',
      'A proof for a subset of the notes of a key has the same tag. So a wallet gains nothing from a split.',
      { fig: 'coinholder', cap: 'From a note to one counted ballot. Each arrow is a check inside the proof or a rule of the count.' },
      { h: 'The recursion' },
      'The step circuit checks the proof of the step before, then one note: statements 4 to 7, and the new sum. The state holds the round, the two roots, a hash of the keys, the sum and the last nullifier.',
      'The closing circuit checks the last step, the tag, the spend authority, w and c. Its proof is the authentication proof. The proofs of the steps stay in the wallet.',
      { h: 'Measured, and what remains' },
      'On a laptop with 6 threads, the authentication proof takes 3.6 seconds for one note. Each further note adds about 2.2 seconds. It is about 114 kB for each number of notes.',
      'The experiment leaves out the spend authority, and it uses its own hash trees in place of the Orchard trees. Its proof size still moves by about 1 kB.',
      { ul: [
        'The time and the memory on a phone: no measurement covers a phone.',
        'The hash of the trees of the coinholder module: it waits for a review.',
        'How a hardware wallet signs the hidden weight.'
      ] },
      { h: 'The wallet and the private query' },
      'For each note, the proof needs two paths. The wallet has the path in the tree of note commitments in its own wallet data. The path that shows the note is unspent is in the tree of spent nullifiers, which only a node holds.',
      'A nullifier shows which note it spends. So the wallet gets that path with a private query, PIR, private information retrieval: the server answers and does not learn the question.',
      'A clerk serves these queries, and each other observer should. The wallet checks each path against `nf_root`, so the server needs no trust. The wallet sends its queries and its ballot to different observers.',
      { fig: 'pirNeed', cap: 'The wallet fetches the unspent paths, and the server learns no note.' },
      { h: 'Padding the queries' },
      'The number of queries still shows the number of notes. So the wallet adds queries for random positions, up to 8, 16, 32, 64, and then each multiple of 64.',
      { fig: 'pirPad', cap: 'Three wallets, three padded counts. The server sees only the count.' }

    ],
    fig: 'recursion', live: true, cap: 'Add notes. The chain of steps grows, and the proof in the ballot keeps its size. The times are for a full ballot on a laptop.',
    src: 'Draft 5, sections 3 and 5, Security and privacy considerations, Open issues. Experiment report, sections 6.2 and 9.'
  },

  /* ================================================================ cast */
  {
    id: 'cast-2', subject: 'cast', level: 2, short: 'messages',
    title: 'The network: messages and rules',
    gist: 'A network with one entry point can keep a ballot out. So the nodes form a peer-to-peer network in the model of the Bitcoin network: every node can carry every ballot.',
    needs: ['cast-1'],
    wide: true,
    body: [
      { h: 'What it is' },
      'The network connects the observers and the clerks of a round. Each node holds the ballots, checks each one and passes it on. Wallets and trustees only connect to it: they accept no connection.',
      'Each connection uses TLS 1.3 with the hybrid key exchange `X25519MLKEM768`. It joins X25519 with ML-KEM-768, so the traffic stays secret as long as one of the two holds.',
      { h: 'How a ballot travels' },
      { ol: [
        'The wallet sends its ballot to one clerk and to one other observer, in a `ballot` message.',
        'Each node checks both proofs, stores the ballot and answers `stored`.',
        'After a short random delay, the node announces the hash of the ballot to its peers with `inv`.',
        'A peer that lacks the ballot asks for it with `getdata`, and gets the `ballot`.',
        'When a clerk writes a batch root on Zcash, the wallet asks for its `receipt`: the path from its ballot to that root.'
      ] },
      { fig: 'gossip', cap: 'One ballot moves from a wallet to two nodes, message by message.' },
      { h: 'What it prevents' },
      { ul: [
        'A blocked entry point. A wallet sends to two nodes with different operators, and every node passes a valid ballot on.',
        'A dropped ballot that nobody notices. The wallet waits for a receipt, and it sends the ballot again to other nodes when none comes.',
        'A flood of faults. A node gives points to a peer for each fault, and at 100 points it bans that address for 24 hours. It never bans a clerk of the round file.'
      ] },
      { h: 'The rules' },
      { ul: [
        'Each side sends `hello` first and answers with `helloack`. A node closes a connection with a different round or an unknown version.',
        'A node passes on only valid ballots. It announces a new ballot after a random delay of 0 to 2 seconds.',
        'A node that sees a new [[receipts-1|batch root]] on Zcash asks its peers for the leaf list with `getleaves`. It checks the list against the root and fetches each ballot that it lacks. If no peer holds the list, it connects to that clerk.',
        'A node keeps 8 outgoing connections and accepts up to 125. A new node starts from the addresses of the clerks in the round file.'
      ] },
      { h: 'In detail: the messages of a ballot' },
      'Each message has one byte encoding and a size limit: at most 2,000,000 bytes.',
      { table: { head: ['Message', 'Content', 'Use'], rows: [
        ['`hello`, `helloack`', 'The version, the round, the Zcash height of the sender and its address', 'The first exchange of each connection'],
        ['`inv`', 'A list of hashes of ballots or leaf lists', 'Announces what the sender holds'],
        ['`getdata`', 'A list of ballot hashes', 'Asks for these ballots'],
        ['`ballot`', 'One ballot, at most 1 MiB', 'Gives one ballot'],
        ['`stored`, `refuse`', 'A ballot hash, and a reason code for a refusal', 'Tells the sender what the node did'],
        ['`notfound`', 'A list of hashes', 'The sender does not hold them']
      ] } },
      { h: 'In detail: the other messages' },
      'These messages serve the receipts, the addresses of other nodes, the result and the private queries.',
      { table: { head: ['Message', 'Content', 'Use'], rows: [
        ['`getleaves`, `leaves`', 'A batch root; its list of ballot hashes', 'Ask for and give one [[receipts-2|leaf list]]'],
        ['`getreceipt`, `receipt`', 'A ballot hash; the path to its batch roots', 'Give a wallet its receipt'],
        ['`getaddr`, `addr`', 'Nothing; a list of addresses', 'Ask for and give the addresses of other nodes'],
        ['`getsum`, `sum`, `getresult`, `result`', 'A trustee number, its sum file, the result', 'Serve the sums and the result'],
        ['`pirquery`, `pirreply`', 'One private query of the authentication module', 'Serve the [[plugin-3|private query]] of a wallet']
      ] } }
    ],
    src: 'Draft 3, section 12, open issues 7 and 8.'
  },
  {
    id: 'cast-3', subject: 'cast', level: 3, short: 'privacy',
    title: 'What the network can learn about a voter',
    gist: 'A node that gets a ballot directly from a wallet sees an IP address and nothing of the vote. The risk is a link, if T trustees collude.',
    needs: ['cast-2'],
    body: [
      { h: 'What a node learns' },
      'A node cannot read a ballot. Other nodes do not know where a ballot came from.',
      'The risk is a link. Assume that T trustees collude and decrypt single ballots. A node that knows the IP address of a ballot then learns the choice and the weight of that address.',
      { h: 'How a wallet hides its address' },
      'Only a hidden IP address removes this link. A wallet should send through a relay, for example an OHTTP relay or Tor. The relay and the node should have different operators.',
      { ul: [
        'A wallet should use different observers for its [[plugin-2|private queries]] and for its ballot.',
        'A user with more than one right to vote should send its ballots at different times.',
        'The [[receipts-1|batch roots]] show roughly when a clerk got a ballot. A root that covers more ballots hides one among them.'
      ] },
      { h: 'A recording of the traffic' },
      'Each connection uses TLS 1.3 with a hybrid post-quantum key exchange. So a recording of the traffic does not link an address to a ballot later, as long as ML-KEM-768 holds. The traffic shows no vote in any case: the vote itself has post-quantum encryption.',
      { h: 'Other limits of the network' },
      { ul: [
        'A party with one right to vote can send many valid ballots with the same tag. Only the first counts, and each node limits its connections and the size of each message.',
        'A wallet that goes offline after it sends does not learn that each node dropped its ballot.',
        'A majority of dishonest clerks can still keep a ballot out. An open entry makes this visible.'
      ] }
    ],
    fig: 'ipPrivacy', cap: 'With a relay, no single party holds both the IP address and the ballot.',
    src: 'Draft 3, section 10, Security and privacy considerations. Talk slide "Information leakage: the remaining cases".'
  },

  /* ================================================================ receipts */
  {
    id: 'receipts-2', subject: 'receipts', level: 2, short: 'records',
    title: 'The log on Zcash: records and reading',
    gist: 'A ballot does not fit on Zcash, and a list that one party keeps can change in secret. So each clerk writes 32-byte records on Zcash, where nobody can rewrite them.',
    needs: ['receipts-1'],
    body: [
      { h: 'What it is' },
      'The log of a clerk is the list of its records on Zcash. A record holds a batch root: a 32-byte fingerprint of a batch of ballots. The ballots stay off chain, in the network.',
      { fig: 'leafList', cap: 'The root is on Zcash. The leaf list and the ballots are in the network.' },
      { h: 'What it is for' },
      'Zcash fixes the order and the time of each record, and nobody can rewrite it. So a ballot behind a batch root has a public receipt. Zcash has one chain, so a clerk cannot show two different logs to two readers.',
      'A light client can read through a lightwalletd server. A server can hide a transaction, so a light client asks two or more servers. A leaf list is off chain, so a reader checks it against its root.',
      { h: 'How a clerk writes its log' },
      { ol: [
        'It checks each ballot that it gets and stores each valid one.',
        'When it holds `batch_size` new ballots, or when the `posting_window` ends with at least one new ballot, it builds a batch root.',
        'It writes the root on Zcash in one record, signed with its post-quantum key.',
        'It publishes the leaf list of the root in the network, and it serves each ballot of its log.'
      ] },
      { fig: 'clerkLogPlay', cap: 'Ballots in, a batch root on Zcash, the leaf list in the network.' },
      { h: 'Batching many ballots' },
      'The round file sets `batch_size` to 1 for a first round, so each ballot gets its root, and its receipt, at once. The `posting_window` is 24 blocks, about 10 minutes.',
      'A larger batch size puts many ballots under one root, so a clerk pays for fewer records. For a small batch, a clerk can write a list of hashes in place of a root. [[receipts-3|The cost]] gives the numbers.',
      { h: 'The rules of a clerk' },
      { ul: [
        'It includes each valid ballot that it holds, also when other clerks did.',
        'It never includes a ballot that it does not hold or that is not valid.',
        'It includes a valid ballot that has an open entry, when it holds that ballot.'
      ] },
      { h: 'The open entry' },
      'A wallet can write the hash of its own ballot on Zcash: an open entry. It pays 100 zatoshis to `round_address` from the shielded pool, so no address of the voter appears.',
      'An open entry is evidence. It makes an omission visible, and it does not force the count.',
      { fig: 'openEntry', cap: 'An open entry makes an omission visible. It does not force the count.' },
      { h: 'How anyone reads the logs' },
      { ol: [
        'List the transactions of each clerk address and of the round address.',
        'Keep the records and open entries with the right identifier and `confirmations` blocks above them.',
        'Get the leaf list of each batch root from the network, and check it against the root.',
        'Order everything by position: block height, then place in the block, then place in the list.'
      ] },
      { fig: 'readLogPlay', cap: 'A reader lists the records, checks each leaf list and orders the ballots.' },
      { h: 'In detail: a record' },
      'A record spends from the transparent address of its clerk and has exactly one `OP_RETURN` output, of about 80 bytes. The Bonsai signature of that input authorizes it. Bonsai is a post-quantum signature built from hashes.',
      { table: { head: ['Field of the data', 'Content'], rows: [
        ['Magic value', 'Marks the data of a Sumi record'],
        ['Version', 'The version of the record format'],
        ['Kind', 'Batch root, list of hashes, certificate or open entry'],
        ['Application identifier', 'The full 32 bytes in the first record of a log; a short form later'],
        ['Payload', 'A root, one or more hashes, or a certificate']
      ] } },

    ],
    fig: 'log', cap: 'One record. Zcash holds 32 bytes for any number of ballots.',
    src: 'Draft 2, sections 1 to 6, Rationale. Draft 3, sections 4 to 6.'
  },
  {
    id: 'receipts-3', subject: 'receipts', level: 2, short: 'costs',
    title: 'Costs, size and the choice of a root',
    gist: 'A record costs about 0.0005 ZEC, nearly all for its post-quantum signature. With a batch size of 1, a clerk pays one record for each ballot. A longer posting window groups ballots and lowers the cost.',
    needs: ['receipts-2'],
    body: [
      { h: 'The fee of a record' },
      'The fee rule of ZIP 317 counts logical actions, at 5,000 zatoshis each. ZIP 273 counts a post-quantum input by its size: one logical action for each 800 bytes. A Bonsai input of 7,903 bytes counts as 10, and the record as a whole counts as 10.',
      'So a record costs about 0.0005 ZEC. With the lower fee of 1,000 zatoshis for each action that ZIP 317 also describes, it costs 0.0001 ZEC.',
      { h: 'The cost of a round' },
      'With a `batch_size` of 1, a clerk writes one record for each ballot: about 0.2 ZEC for 400 voters. For a larger round, the `posting_window` caps the number of records. A clerk writes no root when it holds no new ballot, so the real cost is often lower.',
      { table: { head: ['Posting window', 'Batch roots at most in three weeks', 'Largest cost of a clerk'], rows: [
        ['10 minutes', '3,024', 'about 1.5 ZEC'],
        ['1 hour', '504', 'about 0.25 ZEC'],
        ['6 hours', '84', 'about 0.04 ZEC']
      ] } },
      { h: 'A root or a list of hashes' },
      'With a list of hashes, each reader sees on Zcash which clerk wrote which hash. With a root, the leaf list is off chain, so a clerk can show it to some parties only.',
      'So no decision of Sumi reads the content of a root directly. The [[close-1|certificates]] decide, and they are on Zcash.',
      'An earlier design wrote each ballot hash on Zcash for each clerk, and each party counted from Zcash alone. It needs one record for each ballot and clerk in every round, so it does not scale to a large round.',
      { fig: 'size', cap: 'To scale: a hash, a memo field and one ballot. Each small square is 512 bytes.' }
    ],
    fig: 'cost', live: true, cap: 'A longer posting window costs less, and the receipt comes later. The round lasts three weeks.',
    src: 'Draft 2, section 7, Rationale. Draft 3, section 13, Rationale.'
  },

  /* ================================================================ close */
  {
    id: 'close-2', subject: 'close', level: 2, short: 'rules',
    title: 'Certificates and the final list: the rules',
    gist: 'After the round, each clerk states on Zcash which logs it holds in full, so that everyone counts the same ballots.',
    needs: ['close-1'],
    body: [
      { h: 'What it is' },
      'A certificate is one record that a clerk posts on Zcash after the close. It holds a bitmap: one bit for each clerk of the round file.',
      'A set bit means: I hold every ballot of that clerk\'s log, and each one is valid. Everyone reads the same certificates, so everyone counts the same ballots.',
      { h: 'How it works' },
      'A log counts when more than half of the clerks set its bit. The counted list joins every log that counts. The logs need not be equal: only the first valid ballot for each tag counts.',
      { fig: 'certificate', cap: 'Five clerks and their bitmaps. Select a clerk to change its behaviour.' },
      { h: 'When the clerks post them' },
      { ol: [
        'The round ends at the close height. No batch root above it counts.',
        'During the close delay, 24 blocks, the network brings every ballot to every honest clerk.',
        'In the certificate window, each clerk checks each log and posts its bitmap.',
        'A log counts if more than half of the clerks set its bit.',
        'Each party builds the final list from the logs that count.'
      ] },
      { fig: 'closePlay', cap: 'Each clerk posts its bitmap. A log with a majority counts.' },
      { h: 'How anyone builds the final list' },
      { ol: [
        'Take each batch root of each certified log at or below the close height.',
        'Order the ballots by the position of the root on Zcash, then by their place in the batch. A ballot in two roots takes its earliest position.',
        'Leave out each invalid ballot.',
        'For each tag, keep only the first valid ballot.'
      ] },
      { fig: 'finalListBuildPlay', cap: 'Certified logs in order, invalid ballots out, one ballot for each tag.' },
      { h: 'What it prevents, and what it costs' },
      'With a majority, an honest clerk holds every log that counts, so its data stays available. A dishonest minority cannot keep an honest log out. The bits are on Zcash, so a log counts for every party or for no party.',
      'The cost: one more record for each clerk after the close. And a dishonest majority of the clerks can still leave a ballot out or stop the count.',
      { h: 'A log with a hidden ballot' },
      'A clerk can write a batch root and hide a ballot behind it. No honest clerk then sets its bit, and the whole log is dropped. The honest ballots of that log still count, because the network brought them to the honest clerks too.',
      { fig: 'finalList', cap: 'Clerk 5 holds the ballots A, B and X. Switch the hiding of X on and off.' },
      { h: 'In detail: the certificate' },
      { ul: [
        'The certificate window is the 48 blocks of `cert_window` after the close height plus the close delay.',
        'Each clerk posts one certificate in that window. A certificate outside it does not count. If a clerk posts two, the first counts.',
        'The bitmap has one bit for each clerk of the round file, in its order. A reader ignores a bitmap of the wrong length.',
        'A clerk sets its own bit. A clerk that posts no certificate sets no bit.',
        'A clerk serves each ballot and each leaf list of each log whose bit it set.',
        'The final list is fixed when the window has `confirmations` blocks above it.'
      ] }
    ],
    src: 'Draft 3, sections 8 and 9, Security and privacy considerations. Talk slides "A certificate: one bit for each clerk" and "A log with a hidden ballot does not count".'
  },
  {
    id: 'close-3', subject: 'close', level: 3, short: 'why bits',
    title: 'Why certificates: the attack and the other designs',
    gist: 'An earlier design let each clerk post the root of its full list at the close. One late ballot could split the honest clerks. Bits on fixed logs avoid this.',
    needs: ['close-2'],
    body: [
      { h: 'The attack on a closing root' },
      'In that design, the root that a majority of the clerks wrote gave the final list. A dishonest party releases one ballot late, to some honest clerks only.',
      'Then the full lists of the honest clerks differ, and no root gets a majority. A second round of roots can be split in the same way.',
      'With certificates, a clerk never states a full list. Each log is already fixed on Zcash. A clerk only says that it holds all of log j, or nothing.',
      'The count of bits is on Zcash, so a log counts for every party or for no party.',
      { h: 'The network assumption' },
      'Two goals, no censorship and conclusion, need one assumption. The network brings each ballot of an honest log to each honest clerk within the close delay.',
      'If the delay is too short, an honest clerk does not set the bit of an honest log. A full Zcash block space can also delay a certificate. So the round file gives a close delay of 24 blocks and a certificate window of 48 blocks.',
      { h: 'Other designs, and why they lose' },
      { ul: [
        'One record for each ballot and clerk, so that each party counts from Zcash alone: it does not scale to a large round.',
        'Data availability sampling: two parties can get different answers. A poll is small, about 43 MB for 400 ballots, so each observer downloads all.',
        'A challenge game on Zcash: it needs a period for answers after each dispute.',
        'A list from the trustees: it gives the key holders a second power.',
        'A separate chain: it needs operators for each poll. It stays the fallback.',
        'One aggregate proof of all ballots, a later option: the ballots need not be public, and no party can count them again.'
      ] }
    ],
    fig: 'closingRoot', live: true, cap: 'Clerk 5 holds ballot X and shows it late. Select how many of the four honest clerks get X in time.',
    src: 'Draft 3, Rationale, Security and privacy considerations, open issue 2. Draft 1, Rationale. Talk slide "The attack on a closing root".'
  },

  /* ================================================================ count */
  {
    id: 'count-2', subject: 'count', level: 2, short: 'trustee steps',
    title: 'Trustee operation: the steps and the rules',
    gist: 'A trustee could decrypt a single ballot or publish a false total. So its steps let it decrypt only sums, each with a proof.',
    needs: ['count-1'],
    body: [
      { h: 'What a trustee does' },
      'A trustee is online two times in a round. Before the round, it makes its round key, alone. After the close, it computes its own total from public data, decrypts only that total and publishes it with a proof.',
      { fig: 'trustee', cap: 'A trustee is online two times in a round, for a short time.' },
      { h: 'The steps after the close' },
      { ol: [
        'Read the logs on Zcash. Wait until the last block of the certificate window has `confirmations` blocks above it.',
        'Compute the certified logs, and get the leaf list of each of their batch roots at or below the close height.',
        'Fetch each ballot from two or more observers with different operators, and check it. If none serves a ballot, ask each clerk that set the bit of its log.',
        'Compute the final list and the encrypted totals. Add the ciphertexts itself.',
        'Decrypt each total and make the decryption proof.',
        'Publish the sum and the proof as a static file under its own domain name.'
      ] },
      { fig: 'trusteeStepsPlay', cap: 'Read Zcash, fetch the ballots, add, decrypt only the sum, publish.' },
      { h: 'What the rules prevent' },
      { ul: [
        'It does not decrypt before step 1, and it never decrypts a single ballot or a value from a different party.',
        'It decrypts the totals of one list only. Its program stores a hash of the list and refuses a second one.',
        'It does not publish the sum of one slice if the list has more than one slice.',
        'It deletes its round key and each decrypted value when the result is public, or at a fixed time after the close.',
        'It sends no message to a different trustee, takes part in no key generation, and makes no complaint about a ballot.'
      ] },
      'A valid sum is unique for one list. So a trustee cannot show two different valid sums to two parties.',
      { h: 'In detail: slices, the sum file and one limit' },
      'The counted list is cut into slices of at most 2^20 ballots. The trustee decrypts each slice in one step and publishes only the full sum, which covers each question of the round.',
      'If T trustees decrypt early, they learn partial results. The rules forbid it, and no mechanism enforces it.',
      'The sum file sits at `https://<domain>/.well-known/zcash-poll/<config_id>/<round_id>/sum`. Observers fetch it and serve it to wallets. A trustee sends no sum to Zcash and none to the clerks.'
    ],
    src: 'Draft 4, sections 2 to 6, Security and privacy considerations. Draft 3, section 1.'
  },
  {
    id: 'count-3', subject: 'count', level: 3, short: 'noise',
    title: 'The decryption proof and the noise bound',
    gist: 'Each ballot adds a little noise to a total. The vote proofs bound it, so a slice of 2^20 ballots still decrypts to one value only.',
    needs: ['count-2', 'encryption-2'],
    body: [
      { h: 'The decryption of a slice' },
      'The counted list is cut into slices of M_S ballots. For slice b, U_b is the sum of the parts u, and X_b,i is the sum of the parts x_i.',
      { formula: 'X_b,i − s_i·U_b = Δ·S_b,i + noise' },
      'Trustee i rounds to the nearest S_b,i. Its sum is the sum over all slices, modulo p_j.',
      { h: 'The bound' },
      'The worst noise of a slice is E = M_S·(2·k·d·B² + B). With these values, that is 2^20 · 4,097, about 2^32.',
      'The parameters must make E smaller than half of Δ_j, about 2^33. Then a valid total decrypts to one value only. A voter can pick the worst noise in the allowed range, so the bound uses the worst case.',
      { h: 'The statement' },
      'Public inputs: `round_id`, i, t_i, each total and the sum. The trustee shows that it knows small s_i and e_i with t_i = A·s_i + e_i, and the numbers of each slice, such that:',
      { ul: [
        'each total minus the key part is Δ times the number plus a noise in the range −E to E;',
        'the sum is the sum of these numbers over all slices.'
      ] },
      'The proof must be zero knowledge, because the noise gives information on the key. Its size does not depend on the number of ballots, so a trustee needs no large prover.'
    ],
    fig: 'noise', live: true, cap: 'The worst noise grows with the number of ballots, and a slice keeps it below the limit.',
    src: 'Draft 1, sections 10 and 11, Security and privacy considerations. Draft 4, Rationale. Experiment report, section 3.'
  },

  /* ================================================================ result */
  {
    id: 'result-2', subject: 'result', level: 2, short: 'steps',
    title: 'Computing the result, step by step',
    gist: 'The result is the total weight of each option. A result that only one party computes must be trusted. So any party computes it from the ballots and the sums of the trustees.',
    needs: ['result-1'],
    body: [
      { h: 'How anyone computes it' },
      { ol: [
        'Compute the final list and each encrypted total from Zcash and the ballots.',
        'Check each decryption proof against these totals. Ignore a sum with an invalid proof.',
        'Take T sums with valid proofs.',
        'For each option and each of the two small primes, combine the T sums into one number.',
        'Join the two numbers into one: the total weight of the option.'
      ] },
      { fig: 'resultStepsPlay', cap: 'Recompute the totals, check each proof, take T sums, combine.' },
      { h: 'What it prevents' },
      'The public inputs of a decryption proof are the public key of the trustee and the encrypted total. A total of any other sum has no valid proof, so it is refused.',
      'To recompute the encrypted totals, a verifier needs every ballot of the final list. It fetches them from the clerks and the observers, which serve them.',
      'A wallet reads the result from two or more observers. If they differ, the wallet shows that fact. An observer serves the result as the sums, their proofs and the totals.'
    ],
    fig: 'result', live: true, cap: 'Five trustees and a threshold of 3. Select the trustees that publish a sum.',
    src: 'Draft 1, section 12. Draft 3, sections 10 and 11.'
  },
  {
    id: 'result-3', subject: 'result', level: 3, short: 'interpolation',
    title: 'Why any T sums give the same totals',
    gist: 'The sums of the trustees are points of one polynomial for each option. Interpolation at zero gives its constant term, the total.',
    needs: ['result-2', 'encryption-2'],
    body: [
      { h: 'Why the sums interpolate' },
      'Each ballot shares its vote with polynomials of degree at most T − 1. The share of trustee i is the value at i.',
      'The sum of two such polynomials is a polynomial of the same degree. Its constant term is the sum of the votes.',
      'So the sum of trustee i is the value at i of one polynomial per option, whose constant term is the total.',
      'T points fix a polynomial of degree T − 1. Lagrange interpolation at zero gives:',
      { formula: 'total = Σ λ_i·S_i,   λ_i = Π (x_j / (x_j − x_i)) for j ≠ i' },
      { h: 'What any T sums and fewer sums give' },
      'Any T points of the same polynomial give the same constant term. Fewer than T points fit every possible total, so they show nothing.',
      'In Sumi the numbers are taken modulo p_j. Sumi uses two primes of about 14 bits, and the Chinese remainder theorem joins the two results into one number below their product.'
    ],
    fig: 'sharesAdd', live: true, cap: 'Two ballots, five trustees. Select three trustees or more. The combination always gives the same totals.',
    src: 'Draft 1, sections 6 and 12. Talk slide "Shares add: two ballots, five trustees".'
  },

  /* ================================================================ trust */
  {
    id: 'trust-2', subject: 'trust', level: 2, short: 'who learns',
    title: 'Who learns what',
    gist: 'Some leaks remain, each with a limit. This table shows who learns what, today and in Sumi.',
    needs: ['trust-1'],
    wide: true,
    body: [
      'Today one committee of ten organisations runs the servers, the chain and the key. A server sees the IP address of a wallet that uses no relay.',
      { table: { head: ['Party', 'Today', 'Sumi'], rows: [
        ['The public', 'Each piece of a vote, with its choice', 'Each ballot: a tag, a hidden weight and encrypted shares'],
        ['One operator that gets the vote', 'The choice, its pieces and the IP address', 'A sealed ballot and the IP address'],
        ['Fewer than the threshold', 'Fewer than 7 of the 10: what their servers see', 'Fewer than T trustees: nothing'],
        ['The threshold', '7 of the 10: the IP address, the balance and the choice of each voter', 'T trustees: the weight and the choice of a ballot, and no IP address'],
        ['A later break-in', 'At 7 of the 10: each past round opens', 'At the trustees: nothing, if the keys were deleted'],
        ['Post-quantum encryption', 'No', 'Yes']
      ] } },
      { h: 'The cases that remain in Sumi' },
      'At the threshold, a group that can count all ballots can also open one. Today that group also sees the IP address, so it links a person to a vote.',
      'The first case below leaves no trace, today and in Sumi.',
      { table: { head: ['Case', 'What leaks', 'What limits it'], rows: [
        ['T trustees that collude', 'The weight and the choice of each ballot, with no name', 'Isolated trustees, and a key for one round'],
        ['A wallet that uses no relay', 'Its IP address, to the node it connects to', 'A relay in the wallet'],
        ['A relay and a node that collude', 'The IP address of a sealed ballot', 'Two different operators'],
        ['The server of the [[plugin-2|private query]]', 'That a wallet prepares a ballot', 'It cannot read the query or count the notes'],
        ['The [[receipts-1|batch roots]] on Zcash', 'Roughly when a clerk got a ballot', 'One root can cover many ballots'],
        ['A voter that shows its secret', 'How that voter voted', 'Nothing, as today']
      ] } }
    ],
    src: 'Talk slides "Information leakage: today and the new design" and "Information leakage: the remaining cases".'
  },
  {
    id: 'trust-3', subject: 'trust', level: 3, short: 'arguments',
    title: 'The assumptions and the arguments',
    gist: 'The goals of the board with their assumptions, the arguments for the trustees, and why each party computes the snapshot roots.',
    needs: ['trust-2'],
    wide: true,
    body: [
      { h: 'What it is' },
      'This page gives the reason that each goal of the board holds, and the assumption that it needs. Then the same for the trustees and for the snapshot roots.',
      'One case remains. A dishonest majority can certify a log that no honest clerk holds. Then the trustees cannot get its ballots, and the round cannot end.',
      { table: { head: ['Goal of the board', 'Why it holds', 'Assumption'], rows: [
        ['Agreement', 'Each party reads the batch roots and the certificates from Zcash and applies one rule.', 'None'],
        ['Data', 'A majority set the bit of each certified log, so an honest clerk holds it and serves it.', 'A majority of honest clerks'],
        ['No censorship', 'Each honest clerk includes each valid ballot. The honest majority certifies each honest log.', 'A majority of honest clerks, and the [[close-3|network assumption]]'],
        ['Conclusion', 'A dishonest minority cannot stop the certification of the honest logs.', 'The same two'],
        ['No wait', 'The proof of the right to vote is inside the ballot.', 'For the receipt: one honest clerk gets the ballot']
      ] } },
      { h: 'The trustees' },
      { ul: [
        'Fewer than T shares fit every possible vote, so fewer than T trustees learn nothing.',
        'The result is correct if all trustees are dishonest, because each sum has a proof and a valid sum is unique.',
        'More than f trustees can stop the result. They cannot change it or stop it in secret.',
        'A leaked round key before deletion lets its holder decrypt one share of each ballot.'
      ] },
      { h: 'The snapshot roots' },
      'The chain at one height gives one set of notes and one set of spent notes. Each set has one root. So no party supplies the roots: each trustee and each observer computes them from its own Zcash node.',
      'A result needs T sums, so one honest trustee or more computed the roots itself. One risk stays: one program with a fault gives the same false root to all. So two independent programs should exist.'
      ,{ fig: 'snapshot', cap: 'The chain at one height gives one set. So each party computes it.' }
    ],
    src: 'Draft 3, Security and privacy considerations. Draft 4, Security and privacy considerations. Draft 5, section 1 and Security and privacy considerations.'
  },

  /* ================================================================ status */
  {
    id: 'status-2', subject: 'status', level: 2, short: 'numbers',
    title: 'The measurement in detail',
    gist: 'A ballot must be cheap enough to make and to check. These are the measured times and sizes, and what the measurement covers.',
    needs: ['status-1'],
    wide: true,
    body: [
      { h: 'What was measured' },
      'The measurement makes one full ballot and checks it on a laptop, with 1 and 6 threads. It covers 1, 3 and 8 notes, and 4 and 7 trustees.',
      { table: { head: ['Wallet time of a ballot', '1 note', '3 notes', '8 notes'], rows: [
        ['4 trustees, 1 thread', '6.5 s', '14.5 s', '34.0 s'],
        ['4 trustees, 6 threads', '3.8 s', '8.2 s', '18.4 s'],
        ['7 trustees, 6 threads', '3.9 s', '8.3 s', '18.5 s']
      ] } },
      { table: { head: ['Size of a ballot', '4 trustees', '7 trustees'], rows: [
        ['Ballot in total', '214 kB', '215 kB'],
        ['Authentication part', '114 kB', '114 kB'],
        ['Vote part: the encrypted vote and its proof', '100 kB', '102 kB']
      ] } },
      'A verifier checks one ballot in about 0.42 seconds on 1 thread. The vote proof alone takes 0.21 seconds on 6 threads.',
      { h: 'Not covered' },
      { ul: [
        'A phone. No number here is from a phone.',
        'The spend authority of the notes, and the real note trees of Zcash.',
        'A fixed proof size. Both proofs still move by about 1 kB.',
        'More than one question in a ballot.',
        'A written proof of zero knowledge. Both proofs are masked, and tests check this.'
      ] },
      { h: 'The proof system' },
      'The proof system is a [[https://github.com/nikkolasg/halo2/tree/hinoki-recursion-showcase|fork of Hinoki]]. [[https://github.com/zcash/halo2/pull/1021|Hinoki]] is a prover for halo2 that uses hashes only. The fork proves circuits full of hashes, and recursion, much more efficiently. The measurement runs on the fork.',
      'The hash of the design is SHA3-256, which the fork proves at a low cost. No value of the system uses an algebraic hash.'
    ],
    src: 'Experiment report, sections 6.3 and 9. Talk slides "The open part: the proof system" and "The parameters of the design". Draft 1, section 1.'
  },
  {
    id: 'status-3', subject: 'status', level: 3, short: 'parameters',
    title: 'The parameters in the ZIPs',
    gist: 'The ZIPs give a value to each parameter. Here are the main values, and the values that wait for a review.',
    needs: ['status-2'],
    wide: true,
    body: [
      { h: 'What they are' },
      'The parameters fix the size and the timing of a round. The round file carries them, so each party uses the same values.',
      { table: { head: ['Parameter', 'Value in the ZIPs'], rows: [
        ['Number of clerks', '5, from 3 to 64'],
        ['Ballots in one batch root', '1 for a first round'],
        ['Longest wait before a batch root', '24 blocks, about 10 minutes'],
        ['Delay before the certificates', '24 blocks, about 10 minutes'],
        ['Window for the certificates', '48 blocks, about 20 minutes'],
        ['Confirmations', '24 blocks, about 10 minutes'],
        ['Deadline for the totals of the trustees', '3,456 blocks, about 24 hours'],
        ['Time that a clerk keeps the ballots', '103,680 blocks, about 30 days'],
        ['Amount of an open entry', '100 zatoshis'],
        ['How far below the tip the snapshot is', '100 blocks'],
        ['Key exchange of the network', 'TLS 1.3 with X25519MLKEM768']
      ] } },
      { h: 'Values that wait for a review' },
      { ul: [
        'The parameters of the lattice encryption and of the shares.',
        'The hash, SHA3-256, which the proof system must prove at a low cost.',
        'The key signature on the ring of the encryption.',
        'The verifying keys of the circuits.',
        'The hash of the trees of the coinholder module.'
      ] },
      '[[https://github.com/nikkolasg/zips/blob/pq-coinholder-polling/zips/draft-nikkolasg-pq-polling-0-index.md#open-parameters-of-the-whole-set|The index of the ZIPs]] lists every parameter, with its value and its reason.'
    ]
  }
  ];


  /* The tree of the site.
     sections > concepts (the story, one screen at a time) > views (exact functions) > views (technical).
     A screen: t = title, x = a few short lines, fig = a living figure, big = a centred statement,
     deeper = the views that this screen opens. The story is read with the forward control. */
  var sections = [
    { id: 'front', name: 'Sumi', hidden: true },
    { id: 'today', name: 'The vote today' },
    { id: 'new', name: 'The new vote' }
  ];

  var concepts = [
    { id: 'sumi', section: 'front', name: 'Sumi', views: [], screens: [
      { t: 'Sumi: a post-quantum, censorship-resistant voting system built on Zcash', front: true,
        x: ['Zcash coin holders vote in one step.', '[[https://github.com/nikkolasg/zips/blob/pq-coinholder-polling/zips/draft-nikkolasg-pq-polling-0-index.md|Specifications]] · [[https://github.com/nikkolasg/halo2/tree/hinoki-recursion-showcase|Proofs: a fork of Hinoki]] · Code:\u00a0in\u00a0progress'],
        list: ['Many parties carry each ballot: none can keep it out.', 'Unlike today, no single vote is ever decrypted.', 'Zcash is the board: no new chain, no new validators.', 'Trustees work alone: no key ceremony, no trusted setup.', 'Fast: a laptop makes a ballot in 4 seconds, and anyone checks it in 0.4 seconds.'],
        fig: 'frontPlay' }
    ] },
    { id: 'today', kick: 'The vote today', section: 'today', name: 'How it works today', views: ['today-2'], screens: [
      { t: 'How coin holders vote today', x: ['Today one group stands between the voter and the result: it takes the vote, records it, and holds the key that opens it.'], fig: 'todayPlay' },
      { t: 'What is wrong with it', x: ['One group holds every power over the vote, and no voter can check it.'], olist: ['A vote can be left out: the key holders decide what enters.', 'No separation of duties: one group runs every part.', 'Operators see each choice, so they can drop the votes for one option.', 'Key holders need long-term identities, and nothing is post-quantum.', 'Nobody can check the authorization, so the same coins can vote two times.', 'Each round needs a joint key ceremony; seven can open any vote.'], fig: 'weakPlay', deeper: ['today-2'] }
    ] },
    { id: 'goals', kick: 'The guarantees', section: 'new', name: 'Guarantees', views: ['goals-2'], screens: [
      { t: 'What the system guarantees', x: ['The new vote keeps five promises, each with its own part.'], list: ['[[cast|Censorship resistant]]: no party can keep a ballot out.', '[[encryption|Private]]: no party sees a choice or a weight.', '[[result|Verifiable]]: anyone checks each step, up to the result.', '[[pq|Post-quantum]]: a recorded vote stays closed to a quantum computer.', '[[auth|Modular]]: the rule for who may vote changes alone.'], fig: 'goalsPlay', deeper: ['goals-2'] }
    ] },
    { id: 'roles', kick: 'The parties', section: 'new', name: 'The parties', views: ['roles-2'], screens: [
      { t: 'Separate the roles', big: true, p: 'Each promise depends on who holds what. A party with both the ballots and the key that opens them can leave a vote out and read the others.', m: 'Four parties share the work. Clerks hold the ballots and no key. Trustees hold the keys, never meet a voter and never open a single vote.' },
      { t: 'The wallet', x: ['The first party is the wallet of the voter. It depends on no server: it builds the whole ballot and its proofs itself, then sends it.'], fig: 'roleWallet' },
      { t: 'Observers', x: ['The wallet sends its ballot to observers. Anyone can check the vote: observers are an open set: anyone runs one at any time, with no permission, to store, check and pass on ballots.'], fig: 'roleObserver' },
      { t: 'Clerks', x: ['Some observers take on a duty: the clerks. A clerk shows on Zcash which ballots live off chain: it writes a fingerprint of the ballots it holds, and it keeps them available to anyone.', 'Clerks are a named, fixed set: the round file lists them.'], fig: 'roleClerk' },
      { t: 'Trustees', x: ['The last party opens the count: the trustees. A trustee can open the count but never meets a voter, so it cannot link a vote to a person.'], fig: 'roleTrustee' },
      { t: 'All four together', m: 'The wallet sends its ballot to observers and clerks, which hold no key and cannot read a ballot. Clerks write receipts on Zcash. The trustees fetch the ballots after the round and never meet the voter.', fig: 'rolesPlay', deeper: ['roles-2'] }
    ] },
    { id: 'ballot', kick: 'The ballot', section: 'new', name: 'The ballot', views: ['ballot-2'], screens: [
      { t: 'Put the vote and its proofs in one sealed ballot', p: 'The work of the wallet comes first: it builds the ballot. Today a server builds the proofs of a vote, so it handles private data of that vote.', m: 'The wallet makes one ballot for all questions: the encrypted vote, two proofs and a tag. There is no registration step, and anyone checks the ballot with public data.', c: 'The price: a ballot is about 214 kB, mostly its two proofs.', fig: 'ballotPlay', deeper: ['ballot-2'] }
    ] },
    { id: 'cast', kick: 'Goal 1, censorship resistant: casting', section: 'new', name: 'Casting', views: ['cast-2'], screens: [
      { t: 'Give each ballot many ways in', p: 'The first promise: no party can keep a ballot out. The ballot is ready, and if one party is the only way in, it can block it.', m: 'A voter posts through a clerk, through an observer, or on Zcash itself.', c: 'The price: an entry on Zcash costs the voter a fee, and it holds only a fingerprint of the ballot.', fig: 'castWays' },
      { t: 'Spread each ballot across independent nodes', p: 'Each of these ways in is one node, and any single node can drop a ballot. Today a carrier also sees the choice, so it can drop the votes for one option.', m: 'Nodes pass each valid ballot on, in the model of the Bitcoin peer-to-peer network. A node sees only an encrypted ballot, so it cannot pick which votes to drop.', c: 'The price: a node sees the IP address of a wallet that uses no relay.', fig: 'castPlay', deeper: ['cast-2'] }
    ] },
    { id: 'board', kick: 'Goal 1, censorship resistant: the board', section: 'new', name: 'The board', views: ['receipts-2'], screens: [
      { t: 'Use Zcash as the board', big: true, p: 'The ballots now spread, so all parties need one shared record of them: a board. Today the board is a separate vote chain, run by the same group that holds the key.', m: 'Zcash gives the order, the time and a record that nobody rewrites. There is no new chain and no new validator.' },
      { t: 'Put only a fingerprint of the ballots on Zcash', p: 'Records on Zcash are small. A ballot is about 214 kB, and a record on Zcash carries a mark of 32 bytes.', m: 'A clerk writes a batch root on Zcash: one 32-byte fingerprint for many ballots.', c: 'The price: a fingerprint proves that a ballot existed, but nobody can count a fingerprint.', fig: 'boardChain' },
      { t: 'Add a data availability layer: the clerks', p: 'So someone must keep the ballots themselves. Everyone needs every counted ballot, or nobody can count.', m: 'A named, fixed set of clerks holds every ballot, serves it to anyone, and writes a receipt on Zcash at once.', c: 'The price: the ballots stay available only while enough clerks are honest.', fig: 'receiptsPlay', deeper: ['receipts-2'] }
    ] },
    { id: 'agree', kick: 'Goal 1, censorship resistant: agreement', section: 'new', name: 'Agreement', views: ['close-2'], screens: [
      { t: 'Count what a majority of clerks confirms', p: 'Each clerk keeps its own log of ballots, and two logs can differ. Everyone must agree on which ballots are available, or parties count different lists.', m: 'After a short delay, each of the N clerks states on Zcash which logs it holds in full. A log counts with a majority of the N.', c: 'The price: a dishonest majority of the clerks can still leave a ballot out or stop the count.', fig: 'closePlay', deeper: ['close-2'] }
    ] },
    { id: 'inputs', kick: 'Goal 1, decentralized: who may vote', section: 'new', name: 'Who may vote', views: [], screens: [
      { t: 'Let each party compute who may vote, from Zcash', p: 'One more list decides the vote: the set of spent coins, which says who may vote. Today one party computes it, and everyone must trust that party.', m: 'No party is trusted for it. Each trustee and each observer computes this set from its own Zcash node, and all get the same value.', fig: 'inputsPlay' }
    ] },
    { id: 'encryption', kick: 'Goal 2, private: encryption', section: 'new', name: 'Encryption', views: ['encryption-2'], screens: [
      { t: 'Add up the votes while they are encrypted', p: 'The second promise: no party sees a choice or a weight. Today the weight is encrypted, but the choice travels in clear text: a carrier reads it, and can drop the votes for one option. Whoever can open a single vote also learns how a person voted.', m: 'The wallet encrypts the choice and the weight together. Each vote is split into shares and encrypted with a lattice encryption. Encrypted votes add up, and only the sum is ever decrypted.', c: 'The price: about 12 kB of ciphertext in each ballot, and one decryption covers at most about a million ballots.', fig: 'encAddPlay' }
    ] },
    { id: 'trustees', kick: 'Goal 2, private: the trustees', section: 'new', name: 'The trustees', views: ['setup-2', 'count-2'], screens: [
      { t: 'Keep each trustee isolated', p: 'Only sums are decrypted, and that needs keys. Today all key holders must join one key ceremony, over a channel between them.', m: 'Each trustee makes its own key for the round, alone: no key ceremony, no trusted setup, no message between trustees. Each fetches the ballots from observers and accepts no connection. It publishes its total at its own web address.', c: 'The price: a ballot holds a share for each trustee, about 100 bytes per trustee and question.', fig: 'isolatedPlay', deeper: ['setup-2'] },
      { t: 'Decrypt only sums, never a single vote', p: 'Each trustee now holds a key. A trustee that decrypts one ballot learns one vote.', m: 'Each trustee adds up the encrypted ballots for it, decrypts only that total and publishes it with a proof.', fig: 'countPlay', deeper: ['count-2'] }
    ] },
    { id: 'result', kick: 'Goal 3, verifiable: the checks', section: 'new', name: 'Verifiable', views: ['result-2'], screens: [
      { t: 'Check each step, from the ballot to the result', p: 'The third promise: anyone checks each step. A step that only one party can check must be trusted.', m: 'Three steps carry a proof. Each ballot uses verifiable encryption: its proof shows that the encrypted vote is well formed. Each trustee total is an intermediate result with a decryption proof. The final result follows from these totals.', fig: 'verifyPlay' },
      { t: 'Make the sum public, and tie each total to it', p: 'Each trustee publishes its own total, so each total must be right. A trustee could publish a false total, or the total of a different set of ballots.', m: 'Anyone recomputes the encrypted sum from the public list. Each total comes with a decryption proof for exactly that sum.', c: 'The price: to check, a party needs every counted ballot, so the ballots must stay available.', fig: 'encCheckPlay', deeper: ['encryption-2'] },
      { t: 'Let anyone compute the result', p: 'Each total is now public and checked. Yet if one party combines the totals, everyone must trust it, and its absence stops the vote.', m: 'Any party takes T valid totals and computes the result. An absent trustee changes nothing.', fig: 'resultPlay', deeper: ['result-2'] }
    ] },
    { id: 'pq', kick: 'Goal 4, post-quantum', section: 'new', name: 'Post-quantum', views: [], screens: [
      { t: 'Use only post-quantum methods for what is recorded', fig: 'pqPlay', p: 'The fourth promise: a vote recorded today stays closed. Yet a quantum computer can later open a curve encryption.', m: 'Votes use a lattice encryption, the proofs rest on hashes, and the records on Zcash carry a post-quantum signature. Only the authentication proof stays classical, like the keys of Zcash notes.', c: 'The price: post-quantum proofs are large, about 200 kB for each ballot.' , deeper: ['goals-3'] }
    ] },
    { id: 'auth', kick: 'Goal 5, modular: authentication', section: 'new', name: 'Authentication', views: ['plugin-2'], screens: [
      { t: 'Separate authentication from voting', big: true, p: 'The fifth promise: the rule for who may vote can change. If the vote proof reads the voter secret, each new rule needs a new vote proof.', m: 'The authentication proof gives two values: an anonymous tag, from the voter secret and the round, and the hidden weight. The vote proof only shows that the voter can open the hidden weight, and that the encrypted vote uses it.', c: 'So the secret can be the key of Zcash notes or an account of a person.', deeper: ['plugin-2'] },
      { t: 'Prove the right to vote and vote in the same ballot', p: 'The right to vote is now one module of the ballot. Today a voter registers, then votes in a second message. The two are linked in time, and the choice is in clear text, so an operator learns who voted for what.', m: 'There is no registration step. The proof of eligibility travels inside the ballot, next to the encrypted vote.', c: 'The price: each ballot carries two proofs, about 114 kB and 87 kB.', fig: 'authFlow', deeper: ['plugin-2'] }
    ] },
    { id: 'trust', kick: 'What we trust', section: 'new', name: 'What we trust', views: ['trust-2'], screens: [
      { t: 'What the trustees are trusted for', x: ['The trustees hold the decryption keys. Privacy holds as long as fewer than T of them work together: then no single vote can ever be read.', 'At least T of them must publish their totals, or the result does not exist. No trustee can change the result, because each total carries a proof.', 'The trustees never meet: no channel between them and no trusted setup.'], fig: 'trustTrustees', deeper: ['trust-2'] },
      { t: 'What the clerks are trusted for', x: ['Censorship is blind: a ballot is fully encrypted and its tag is anonymous. A clerk that drops a ballot cannot aim at a voter or an option.', 'Censorship is also visible. A ballot seen on the network, or its fingerprint on Zcash, that no certified log holds is public evidence.', 'The count still trusts a majority of clerks to state truthfully which ballots they hold. A dishonest majority can leave ballots out or stop the count. It cannot read, change or forge a vote.'], fig: 'trustClerks', deeper: ['trust-2'] }
    ] },
    { id: 'cost', kick: 'The cost', section: 'new', name: 'The cost', views: ['receipts-3'], screens: [
      { t: 'Let the clerks pay for the records', p: 'Each record on Zcash pays a fee, and someone must pay it. A fee for each voter puts a price on a vote.', m: 'Each clerk pays for its own records: about 0.0005 ZEC for one record. With one record for each ballot, a clerk pays about 0.2 ZEC for 400 voters. A voter pays no fee.', c: 'The price: a larger round needs more records, so a longer posting window groups the ballots.', fig: 'costPlay', deeper: ['receipts-3'] }
    ] },
    { id: 'status', kick: 'Benchmarks and links', section: 'new', name: 'Benchmarks and links', views: ['status-2'], screens: [
      { t: 'What is measured', x: ['Last come the costs. On a laptop with 6 threads, a ballot for a wallet with one note takes about 3.8 seconds to make. Each further note adds about 2.2 seconds. A ballot of any size takes about 0.42 seconds to check.'], fig: 'statusPlay', deeper: ['status-2'] },
      { t: 'Specifications and code', big: true, x: ['Six [[https://github.com/nikkolasg/zips/blob/pq-coinholder-polling/zips/draft-nikkolasg-pq-polling-0-index.md|ZIPs]] specify the system. The code is a work in progress.'], list: ['Proofs: a [[https://github.com/nikkolasg/halo2/tree/hinoki-recursion-showcase|fork of Hinoki]] ([[https://hackmd.io/@nikkolasg/r14Qu4OxQe|overview]])', '[[https://github.com/nikkolasg/zips/blob/pq-coinholder-polling/zips/draft-nikkolasg-pq-polling-1-voting-layer.md|1. The ballot, the encryption and the count]]', '[[https://github.com/nikkolasg/zips/blob/pq-coinholder-polling/zips/draft-nikkolasg-pq-polling-2-log-on-zcash.md|2. A public log on Zcash]]', '[[https://github.com/nikkolasg/zips/blob/pq-coinholder-polling/zips/draft-nikkolasg-pq-polling-3-board.md|3. The board: clerks, observers, certificates]]', '[[https://github.com/nikkolasg/zips/blob/pq-coinholder-polling/zips/draft-nikkolasg-pq-polling-4-trustee-operation.md|4. The trustees]]', '[[https://github.com/nikkolasg/zips/blob/pq-coinholder-polling/zips/draft-nikkolasg-pq-polling-5-coinholder-plugin.md|5. The authentication of coin holders]]', '[[https://github.com/nikkolasg/zips/blob/pq-coinholder-polling/zips/draft-nikkolasg-pq-polling-6-network.md|6. The network]]'] }
    ] }
  ];

  /* Each view: the concept it belongs to, its parent view (for a technical view), its address and its short name. */
  var viewMeta = {
    'today-2': { concept: 'today', slug: 'weak-points', name: 'Weak points' },
    'goals-2': { concept: 'goals', slug: 'requirements', name: 'Requirements', title: 'The five goals in detail' },
    'goals-3': { concept: 'goals', parent: 'goals-2', slug: 'post-quantum', name: 'Post-quantum parts' },
    'roles-2': { concept: 'roles', slug: 'duties', name: 'Duties of each role' },
    'ballot-2': { concept: 'ballot', slug: 'format', name: 'Format of a ballot', title: 'The exact format of a ballot' },
    'ballot-3': { concept: 'ballot', parent: 'ballot-2', slug: 'vote-statement', name: 'Vote statement' },
    'encryption-2': { concept: 'encryption', slug: 'encoding', name: 'Shares and ciphertexts', title: 'How a vote is split and encrypted' },
    'encryption-3': { concept: 'encryption', parent: 'encryption-2', slug: 'module-lwe', name: 'Module LWE' },
    'plugin-2': { concept: 'auth', slug: 'interface', name: 'Authentication interface', title: 'The authentication interface and the coinholder module' },
    'plugin-3': { concept: 'auth', parent: 'plugin-2', slug: 'coinholder-proof', name: 'Coinholder proof', title: 'The coinholder proof: statements and recursion' },
    'cast-2': { concept: 'cast', slug: 'network', name: 'Network', title: 'How the network carries a ballot' },
    'cast-3': { concept: 'cast', parent: 'cast-2', slug: 'privacy', name: 'Network privacy' },
    'receipts-2': { concept: 'board', slug: 'log', name: 'Log on Zcash', title: 'The log on Zcash: records, receipts and reading' },
    'receipts-3': { concept: 'cost', slug: 'costs', name: 'Costs', title: 'Costs, the batch rule and the choice of a root' },
    'close-2': { concept: 'agree', slug: 'certificates', name: 'Certificates', title: 'How a certificate is checked, and the final list' },
    'close-3': { concept: 'agree', parent: 'close-2', slug: 'why', name: 'Why certificates' },
    'setup-2': { concept: 'trustees', slug: 'round-file', name: 'Round file and keys', title: 'The round file: who writes it, and what it prevents' },
    'setup-3': { concept: 'trustees', parent: 'setup-2', slug: 'key-signature', name: 'Key signature' },
    'count-2': { concept: 'trustees', slug: 'steps', name: 'Trustee steps' },
    'count-3': { concept: 'trustees', parent: 'count-2', slug: 'noise', name: 'Decryption proof' },
    'result-2': { concept: 'result', slug: 'steps', name: 'Computing the result' },
    'result-3': { concept: 'result', parent: 'result-2', slug: 'interpolation', name: 'Interpolation' },
    'trust-2': { concept: 'trust', slug: 'leaks', name: 'Who learns what' },
    'trust-3': { concept: 'trust', parent: 'trust-2', slug: 'arguments', name: 'Arguments' },
    'status-2': { concept: 'status', slug: 'numbers', name: 'Measurements' },
    'status-3': { concept: 'status', parent: 'status-2', slug: 'parameters', name: 'Parameters', title: 'The parameters in the ZIPs' }
  };

  /* Old page ids that the text still uses, and where they point now. */
  var alias = {
    'today-1': 'today', 'goals-1': 'goals', 'roles-1': 'roles', 'setup-1': 'trustees', 'ballot-1': 'ballot',
    'encryption-1': 'encryption', 'plugin-1': 'auth', 'cast-1': 'cast', 'receipts-1': 'board#2', 'close-1': 'agree',
    'count-1': 'trustees#2', 'result-1': 'result#3', 'trust-1': 'trust', 'status-1': 'status'
  };

  /* The glossary: terms that a reader could not guess. The first use on a screen opens a short
     definition in place, until the reader has seen the place that explains it. */
  var terms = [
    { k: 'binding', re: '\\bhidden weights?\\b', page: 'ballot-2', name: 'Hidden weight', def: 'A commitment that hides the voter\'s weight: a hash of the weight and a random secret. The authentication proof outputs it, and the vote proof uses it.' },
    { k: 'auth-proof', re: '\\bauthentication proofs?\\b', page: 'auth', name: 'Authentication proof', def: 'The proof in a ballot that the voter may vote. It outputs an anonymous tag and the hidden weight.' },
    { k: 'vote-proof', re: '\\bvote proofs?\\b', page: 'ballot', name: 'Vote proof', def: 'The proof in a ballot that shows that the encrypted vote is valid and uses the right weight.' },
    { k: 'decryption-proof', re: '\\bdecryption proofs?\\b', page: 'trustees#2', name: 'Decryption proof', def: 'The proof that a trustee publishes with its total. It shows that the total is the correct decryption of the public sum.' },
    { k: 'key-signature', re: '\\bkey signatures?\\b', page: 'setup-2', name: 'Key signature', def: 'A signature that each trustee makes with its round key. It proves that the trustee knows its secret key.' },
    { k: 'round-file', re: '\\bround files?\\b', page: 'trustees', name: 'Round file', def: 'The signed, public description of one round: the questions, the heights, the clerks and the key of each trustee.' },
    { k: 'round-key', re: '\\bround keys?\\b', page: 'trustees', name: 'Round key', def: 'The key that a trustee makes alone, for one round only. Its public part is in the round file.' },
    { k: 'batch-rule', re: '\\bbatch rule\\b', page: 'receipts-2', name: 'Batch rule', def: 'A clerk writes a batch root as soon as it holds `batch_size` new ballots, or when the `posting_window` ends with at least one new ballot. A first round uses a batch size of 1.' },
    { k: 'batch-root', re: '\\bbatch roots?\\b', page: 'board#2', name: 'Batch root', def: 'A small record of a clerk on Zcash: one hash that covers the ballots that it got since its last root.' },
    { k: 'open-entry', re: '\\bopen entr(?:y|ies)\\b', page: 'cast', name: 'Open entry', def: 'A Zcash transaction of a wallet with the hash of its ballot: public evidence that the ballot exists. The ballot counts when it is in a certified log.' },
    { k: 'leaf-list', re: '\\bleaf lists?\\b', page: 'receipts-2', name: 'Leaf list', def: 'The list of the ballot hashes under one batch root. The clerk gives it to the network.' },
    { k: 'final-list', re: '\\bfinal list\\b', page: 'agree', name: 'Final list', def: 'The ordered list of the ballots of the certified logs, with the first valid ballot for each tag.' },
    { k: 'counted-list', re: '\\bcounted list\\b', page: 'ballot-2', name: 'Counted list', def: 'The final list, with each invalid ballot and each repeated tag left out.' },
    { k: 'close-delay', re: '\\bclose delay\\b', page: 'close-2', name: 'Close delay', def: 'The wait after the close height, about 10 minutes, before the clerks write their certificates.' },
    { k: 'certificate', re: '\\bcertificates?\\b', page: 'agree', name: 'Certificate', def: 'The one record of a clerk after the close: one bit for each clerk, set when it holds all of the log of that clerk.' },
    { k: 'share-moduli', re: '\\bshare modul(?:i|us)\\b', page: 'encryption-2', name: 'Share moduli', def: 'The primes p_j modulo which the shares are computed. Sumi uses two primes of about 14 bits.' },
    { k: 'scale', re: '\\bscale factor\\b', page: 'encryption-2', name: 'Scale factor', def: 'Δ = q / p: the factor that lifts a share above the noise of the encryption.' },
    { k: 'ciphertext', re: '\\bciphertexts?\\b', page: 'encryption-2', name: 'Ciphertext', def: 'One encrypted message: one shared part u, and one part x_i for each trustee.' },
    { k: 'mlkem', re: '\\bML-KEM\\b', page: 'encryption', name: 'ML-KEM', def: 'A standard for post-quantum encryption. The encryption of Sumi uses the same hard problem, module LWE.', cs: true },
    { k: 'slice', re: '\\bslices?\\b', page: 'count-2', name: 'Slice', def: 'A part of the counted list, 2^20 ballots at most, that a trustee decrypts in one step.' },
    { k: 'nullifier', re: '\\bnullifiers?\\b', page: 'plugin-2', name: 'Nullifier', def: 'The public mark that a spent Zcash note leaves on the chain.' },
    { k: 'pir', re: '\\b(?:PIR|private quer(?:y|ies))\\b', page: 'plugin-3', name: 'Private query', def: 'Private information retrieval: a wallet gets one path from a server, and the server does not learn which.' },
    { k: 'zk', re: '\\bzero knowledge\\b', page: 'ballot-2', name: 'Zero knowledge', def: 'A proof is zero knowledge when it shows that its statement is true, and nothing more.' },
    { k: 'malleable', re: '\\bnon-malleable\\b', page: 'ballot-3', name: 'Non-malleable', def: 'A proof is non-malleable when nobody can change it into a different valid proof.' },
    { k: 'bonsai', re: '\\bBonsai\\b', page: 'receipts-2', name: 'Bonsai', def: 'A post-quantum, hash-based signature for transparent Zcash outputs, specified by ZIP 273 and ZIP 274.', cs: true },
    { k: 'suite', re: '\\bsuites?\\b', page: 'setup-2', name: 'Suite', def: 'The named set of choices of a round: the hash, the encryption, the proof system, the log version and the authentication module.' },
    { k: 'confirmations', re: '\\bconfirmations\\b', page: 'receipts-2', name: 'Confirmations', def: 'The number of blocks above a record before the record counts.' },
    { k: 'tag', re: '\\btags?\\b', page: 'ballot', name: 'Tag', def: 'An anonymous public value of a ballot, derived from the voter secret and the round. Only the first ballot with a tag counts.' },
    { k: 'observer', re: '\\bobservers?\\b', page: 'roles#3', name: 'Observer', def: 'A party that stores, checks and passes on every ballot. Observers are an open set: anyone can run one.' },
    { k: 'clerk', re: '\\bclerks?\\b', page: 'roles#4', name: 'Clerk', def: 'A clerk shows on Zcash which ballots live off chain: it writes a fingerprint of the ballots it holds, and it keeps them available to anyone. Clerks are a named, fixed set: the round file lists them.' },
    { k: 'trustee', re: '\\btrustees?\\b', page: 'roles#5', name: 'Trustee', def: 'It holds a decryption key, its own for one round. It meets no voter, and decrypts only its own total.' },
    { k: 'threshold', re: '\\b(?:threshold|T)\\b', page: 'result', name: 'Threshold T', def: 'T, the number of trustees that the count needs. With N trustees, N − T of them can be absent.', cs: true },
    { k: 'snapshot', re: '\\bsnapshot\\b', page: 'plugin-2', name: 'Snapshot', def: 'The Zcash block height at which the coins of a round are counted.' },
    { k: 'close', re: '\\b(?:the close|close height)\\b', page: 'agree', name: 'The close', def: 'The block height at which the round ends. Only records at or below it count.' },
    { k: 'board', re: '\\bthe board\\b', page: 'board', name: 'The board', def: 'The public list of ballots that everyone agrees on.' }
  ];

  /* Old addresses that still open the same page. */
  var oldRoutes = { '#/board/costs': 'receipts-3' };

  var graph = { sections: sections, concepts: concepts, viewMeta: viewMeta, alias: alias, terms: terms, pages: pages, oldRoutes: oldRoutes };
  if (typeof window !== 'undefined') window.SUMI_GRAPH = graph;
  if (typeof module !== 'undefined' && module.exports) module.exports = graph;
})();
