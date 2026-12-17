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
      { h: '1. A vote can be left out' },
      'The same group decides which votes enter and decrypts the result. It can leave out the votes of one option, or hold them back until the end, and nobody can prove it.',
      'The reason is that the key holders are also the validators of the vote chain, a Cosmos-like chain. Two thirds of them decide what enters.',
      { fig: 'voteChain', cap: 'Who decides what enters: the validators today, and a rule that each party reads from Zcash in Sumi.' },
      { h: '2. One group has every duty' },
      'Whoever takes the votes also holds the key. So a few operators together can link a person to a vote, and it leaves no trace.',
      'The reason is that the same ten organisations run the servers, the chain and the key. Each piece goes to 5 of the 10 servers, with the same identifiers for all pieces of one vote.',
      'So any 6 servers hold each piece of each voter. Seven operators together get the exact balance, the choice and the IP address.',
      { fig: 'oneGroup', cap: 'Today one group has three jobs. Sumi puts a wall between the voters and the keys.' },
      { h: '3. The operators see each choice' },
      'A server learns how a person voted, with no key at all.',
      'The reason is that the amount of a piece is encrypted, and the choice is not. Without a relay, the server also sees the IP address. A party that sees the choice can also filter by it.',
      { fig: 'openChoice', cap: 'What a carrier sees: a piece of a vote today, and a ballot of Sumi.' },
      { h: '4. Key holders need long-term identities, and nothing is post-quantum' },
      'Each key holder needs a long-term identity: a key that it registers on the vote chain and keeps from round to round.',
      'The reason is that the shares of each round key are stored on the chain, encrypted to these long-term keys. So whoever later gets seven long-term keys opens each past round.',
      'The system uses no post-quantum cryptography. The votes are ElGamal ciphertexts on an elliptic curve, and the vote chain keeps them.',
      { h: '5. Nobody can check who may vote' },
      'Nobody can check who has the right to vote. One party computes the set of spent notes, and no second party computes it again.',
      'If a spent note is missing from the set, it can register again, and the same coins vote two times. An independent check of the NU7 poll found no missing value.',
      { fig: 'spentSet', cap: 'One computation that nobody repeats today. In Sumi each party computes the same root itself.' },
      { h: '6. Each round needs a joint key ceremony' },
      'A round cannot open until every key holder has taken part in a joint key ceremony. The key they make together decrypts any single vote if seven of them work together.',
      'The reason is that, for each round, the key holders run a distributed key generation together. Each one must send a contribution and then an acknowledgement on the vote chain.',
      { h: 'What changes in Sumi' },
      { ul: [
        'The [[roles-1|roles are separate]]: the party that receives the ballot from the voter holds no decryption key.',
        'Batch roots on the board give each ballot a [[receipts-1|public receipt]], so a received ballot cannot quietly vanish.',
        'A [[ballot-1|ballot]] is encrypted, so no server or node learns a choice.',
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
      { h: 'What censorship resistance requires' },
      'No single party decides which ballots count. The board gives one ordered list of ballots to all parties, and it meets four requirements.',
      { ul: [
        'Agreement means that all parties agree on the [[close-1|final list]] of ballots and on its order.',
        'Availability means that the data of each ballot of the final list stays available.',
        'Censorship resistance means that no party can stop an honest voter or leave out its vote.',
        'Conclusion means that a dishonest voter, dishonest clerks, or fewer absent trustees than the round file allows cannot stop the vote.'
      ] },
      { h: 'What privacy requires' },
      { ul: [
        'No party sees the choice or the weight of a [[ballot-1|ballot]]. This holds against the public and against fewer than T [[roles-1|trustees]].',
        'No party sees which questions a voter skipped.',
        'No trustee gets data from a wallet, and a clerk holds no key.',
        'The work of the wallet does not depend on the weight, so its timing shows no weight.'
      ] },
      { h: 'What verifiability requires' },
      { ul: [
        'Any party checks the validity of a ballot with public data only.',
        'Any party recomputes the final list from Zcash and the ballots.',
        'The result is correct even if all trustees are dishonest, because each total comes with a decryption proof.'
      ] },
      { h: 'What post-quantum security requires' },
      { ul: [
        'Each part of the encryption, the proofs and the count is post-quantum. Each value that it defines uses a hash that is not algebraic.',
        'Each record on Zcash has a post-quantum signature. Only the authentication proof and the TLS check of the setup stay classical. [[goals-3|Post-quantum, part by part]] lists each part.'
      ] },
      { h: 'What modularity requires' },
      { ul: [
        'The rest of the system reads only two values from the [[plugin-1|authentication module]]: the anonymous tag and the hidden weight. The hidden weight is a commitment to the weight of the voter: it fixes the weight and does not show it.',
        'So a new rule for who may vote changes only that module: the ballot, the encryption, the board and the count stay the same.'
      ] },
      { h: 'What the design leaves out' },
      { ul: [
        'The design does not keep a vote secret from T trustees that work together.',
        'It does not prevent vote buying, because a voter can show its secret values to a buyer.',
        'A voter cannot change a ballot, because only the first valid ballot with a tag counts.',
        'The authentication proof is not post-quantum, and each authentication module states which of its parts are post-quantum.',
        'A ballot can be left out of the count when the threshold of trustees work together.',
        'The design does not hide the time at which a clerk received a ballot.'
      ] }
    ],
    src: 'Draft 1, Requirements and Non-requirements. Draft 3, Requirements and Non-requirements.'
  },
  {
    id: 'goals-3', subject: 'goals', level: 3, short: 'PQ parts',
    title: 'Post-quantum, part by part',
    gist: 'Each part that protects a recorded vote is post-quantum. This page lists each part and its scheme.',
    needs: ['goals-2'],
    wide: true,
    body: [
      { h: 'What must be post-quantum' },
      'Every ballot stays public after the round. A quantum computer opens curve encryption, so each part that protects a recorded vote uses a post-quantum method: the encryption, the proofs and the signatures on Zcash.',
      'Two parts are classical: the authentication proof, because the keys of Zcash notes are classical, and the TLS check of a trustee domain in the setup.',
      { h: 'Which scheme protects each part' },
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
      'The TLS check of a trustee domain is the other classical part: [[setup-3|the checks of the setup]] give what a forged certificate allows.'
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
      'Three kinds of parties run a round. The wallet makes and sends the ballot. A clerk checks, stores, passes on and serves ballots, and a clerk with a Zcash key also posts batch roots on the board. A trustee holds a decryption key, states which batches it holds, and decrypts only sums.',
      { h: 'What the wallet does' },
      { ul: [
        'It accepts the [[setup-1|round file]] before it makes a [[ballot-1|ballot]].',
        'It sends its ballot through a relay, such as Tor or an OHTTP relay, to two or more clerks with different operators. The network carries the ballot to the clerks that post batch roots, and the wallet never sends a ballot to a trustee.',
      ] },
      { h: 'How the wallet follows its ballot' },
      { ul: [
        'It shows "sent" when one clerk confirmed that it stored the ballot, and "confirmed" when it has a [[receipts-1|receipt]]: a Merkle path from its ballot to a batch root on the board.',
        'With no receipt in time, it sends the ballot to other clerks, or it posts a batch root over its own ballot. In both cases the ballot itself goes to clerks, so that the clerks pass it on to the trustees.'
      ] },
      { fig: 'wallet', cap: 'The states that a wallet shows, and what it does when no receipt comes.' },
      { h: 'What a clerk does' },
      'A clerk is a program that anyone can run. During the round it checks each ballot that it receives, stores each valid one, passes it on to other clerks and serves it to anyone. It never passes on an invalid ballot. Each clerk serves the leaf list of each batch root that it holds, and a receipt for each ballot under it. So a wallet asks any clerk for its receipt.',
      { fig: 'observer', cap: 'What a clerk does with each ballot that it receives.' },
      { h: 'What a clerk with a Zcash key does' },
      'A clerk that runs with a Zcash key also posts a batch root over its new ballots. By default, it accepts no connection: it opens connections to other clerks and receives the ballots from them. So its Zcash key stays on a machine that the internet cannot reach, and it has no contact with a wallet.',
      'The recommended setting is one root for each ballot, and never later than 24 blocks after a ballot arrives. These values are settings of the clerk, and the round file does not hold them.',
      { fig: 'clerk', cap: 'A clerk with a Zcash key posts batch roots. Every clerk follows the same rules.' },
      { h: 'What a clerk serves to wallets' },
      { table: { head: ['A clerk serves', 'Answer'], rows: [
        ['Submit a ballot', 'Stored or refused, with the reason'],
        ['Get a ballot by its hash', 'The ballot'],
        ['Get the leaf list of a batch root', 'The list'],
        ['Get a receipt for a ballot', 'A Merkle path to a batch root on the board'],
        ['The private query of the authentication module', 'For coin holders: one path, by [[plugin-3|PIR]]'],
        ['Get the key set of the round', 'The N round keys with their key signatures'],
        ['Get the result of a question', 'The sums, their proofs and the totals']
      ] } },
      { h: 'Why no clerk needs trust' },
      'Anyone runs a clerk at any time, with no permission and no listing, and no clerk has a vote on which ballots count. A party checks a ballot against its hash, and a result against its proofs.',
      'So one clerk alone can only drop or withhold data, and a wallet sends each ballot to more than one clerk.',
      { h: 'The duties of a trustee' },
      'A trustee holds one decryption key for the round. During the round, it opens connections to clerks, receives each ballot from a clerk, checks it and stores it. It announces and serves what it holds on the connections that it opened.',
      'After the round, it posts its certificate on the board and asks its peers only for what it does not hold yet. It accepts no connection, so no wallet can send it a ballot, and it sends no message to another trustee. [[count-2|What a trustee does]] gives its steps and its rules.'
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
      'The round file is one public file for one round. It says what the question is, when the round starts and ends, who the trustees are, and which key each trustee uses.',
      { h: 'What the round file is for' },
      'A wallet encrypts its vote to the keys in this file. Each clerk and each trustee counts by the rules in this file. So all parties must hold the same file, and the keys in it must be the real keys of the trustees.',
      { h: 'How it is made' },
      { ol: [
        'The administrators write the first part: the questions, the dates, the names and the rules. They sign it and publish it.',
        'Each trustee reads that part, makes its own key, alone, and adds one block with its public key.',
        'The first part and the blocks of all trustees together are the round file.',
        'Each trustee checks the round file and publishes its hash at its own web address. A wallet accepts the file only when every trustee has done so.'
      ] },
      { fig: 'roundFilePlay', cap: 'The administrators write the first part, each trustee adds its key, and each trustee confirms the result at its own address.' },
      { h: 'What this prevents' },
      { ul: [
        'It prevents a false key. Administrators that put their own key in place of a trustee key can read votes. But the trustee does not confirm such a file, so no wallet accepts it.',
        'It prevents two files for one round, because a trustee confirms one file only. So two groups of voters cannot get two different files.',
        'It prevents a copied key, because each trustee proves that it knows the secret key of its own public key.',
        'It prevents a wrong list of voters, because each trustee computes that list from its own Zcash node, and all blocks must agree.',
        'It prevents a change of rules inside a round, because a wallet or a clerk refuses a file with an unknown rule.'
      ] },
      { h: 'In detail: the names and the trustee block' },
      'The first part is the static file. Its hash is `config_id`, which names the configuration. The hash of the whole round file is `round_id`. Each ballot and each record of the round includes `round_id`.',
      'A block holds `config_id`, the number of the trustee, its domain name, its public round key, its board receiver and a key signature. The board receiver is a transparent Zcash receiver with its Bonsai key data, and each certificate part of the trustee spends from it. For coin holders it also holds the two snapshot roots that the trustee computed from its own Zcash node.',
      '[[setup-3|The key signature]] proves that the trustee knows the secret key.',
      'A trustee confirms one `round_id` at most for one `config_id`. A clerk also checks each key signature and computes the snapshot roots.',
      { h: 'In detail: the questions, the parties and the rules' },
      { table: { head: ['Field', 'Meaning', 'Value'], rows: [
        ['`proposals`', 'For each question: its identifier and its number of options', '2 to 8 options'],
        ['`trustees`, `n`, `f`', 'For each trustee its number and domain name. N trustees, of which at most f can be absent or dishonest, with f less than N / 2. T = N − f.', 'N = 3f + 1 gives T = 2f + 1'],
        ['`auth_plugin`, `w_max`', 'The [[plugin-1|authentication module]] and its parameters, and the largest sum of all weights', '`coinholder-1`'],
        ['`vote_protocol`, `circuit_keys`', 'The suite (the hash, the encryption, the proof system, the record format), and the digest of each circuit key', ''],
      ] } },
      { h: 'In detail: the heights and the timing' },
      'The block counts assume Zcash blocks of 25 seconds, so 24 blocks are about 10 minutes.',
      { table: { head: ['Field', 'Meaning', 'Value'], rows: [
        ['`open_height`, `close_height`', 'The Zcash heights of the start and the end of the round', ''],
        ['`round_address`, `record_amount`', 'The Zcash address of the round, and the amount that each [[receipts-1|record]] pays to it', '100 zatoshis'],
        ['`close_delay`, `cert_window`', 'Blocks after the close height, and blocks of the [[close-1|certificate]] window', '24 blocks; 48 blocks'],
        ['`confirmations`', 'Blocks above a record before it counts', '24 blocks'],
        ['`snapshot_height`, `snapshot_block_hash`', 'The snapshot of the coinholder module', '100 blocks below the tip']
      ] } }
    ],
    src: 'Draft 1, sections 1, 2 and 4. Draft 3, sections 2 and 3. Draft 5, section 1.'
  },
  {
    id: 'setup-3', subject: 'setup', level: 3, short: 'key signature',
    title: 'What the checks of the setup stop',
    gist: 'A dishonest trustee could build its key from the keys of the others. So each trustee signs the round with its round key, and each check of the setup stops one attack.',
    needs: ['setup-2', 'encryption-1'],
    body: [
      { h: 'What the key signature is' },
      'The key signature is a signature that a trustee makes with its own round key, over the configuration and its number. It proves that the trustee knows the secret part of the key that it published.',
      'It stops one attack on the shared encryption, below. Each other check of the setup stops one more attack, in the table at the end.',
      { h: 'The attack without the key signature' },
      'A dishonest trustee makes no key of its own. It builds its key as a combination of T − 1 other round keys.',
      'One random value encrypts the shares of all trustees in a ballot. The same combination of the encrypted shares then cancels the mask. What stays is the vote with a small noise, so that trustee reads each vote alone.',
      'One random value for all trustees keeps the ballot small. So the design needs a defence.',
      { h: 'How the key signature stops the attack' },
      'The key signature proves possession. Only a party that knows small s_i and e_i with t_i = A·s_i + e_i can make it. A combined key has no such secret that somebody knows.',
      'The signature uses the construction of ML-DSA, Fiat-Shamir with aborts, on the ring and the modulus of Sumi. It does not use the proof system. Each clerk checks it.',
      { h: 'What each check of the setup stops' },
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
    title: 'How a ballot is made and checked',
    gist: 'A ballot that needs a trusted checker gives power to that checker. So a ballot is valid by its own public data alone.',
    needs: ['ballot-1'],
    body: [
      { h: 'What it is' },
      'A ballot is one message that holds a whole vote: the right to vote, the encrypted vote and two proofs. A voter makes one ballot for each round, for all questions.',
      'The ballot also holds the anonymous tag, a public value that lets each voter count once, and the hidden weight. The hidden weight is a commitment to the weight of the voter: it fixes the weight and does not show it.',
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
      { h: 'Why a copied proof fails' },
      'Both proofs are zero knowledge: each shows that its statement is true, and nothing more. A party that copies the authentication proof of a different voter cannot open the hidden weight, so it cannot make a vote proof. A copy of the full ballot is the same ballot, with the same vote.',
      { fig: 'binding', cap: 'Three attempts. Select one and see which checks pass.' },
      { h: 'In detail: the parts and their sizes' },
      'A ballot needs no signature of the voter, and it uses no separate hash commitment or blinding factor. The ZIPs fix one byte encoding for each part.',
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
    title: 'What the vote proof shows',
    gist: 'The vote proof shows in zero knowledge five conditions on the secret values of the ballot. Its costly part is a set of polynomial products, checked at one random point.',
    needs: ['ballot-2', 'encryption-2'],
    body: [
      { h: 'Which values the vote proof reads' },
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
      { h: 'How a vote is encoded' },
      { ol: [
        'Split. For each question and option, the wallet splits its weight, or zero, into one share for each trustee.',
        'Pack. The shares of one trustee for all questions go into one message of numbers.',
        'Encrypt. One shared part serves all trustees, and one small part goes to each trustee.',
        'Add. Anyone adds the encrypted ballots, number by number. The sum of the encryptions is the encryption of the sum.'
      ] },
      { fig: 'encodePlay', cap: 'One vote becomes shares, then one encrypted part for each trustee, then sums.' },
      { h: 'What the encoding prevents' },
      'A trustee never decrypts a share of one ballot: it decrypts only the sum of all ballots. Fewer than the threshold of shares fit every possible vote, so a small group of trustees learns nothing.',
      'A skipped question holds an encrypted zero. So nobody sees which questions a voter skipped.',
      { h: 'In detail: the shares' },
      'A share is the value of a random polynomial at the number of the trustee. The constant term of the polynomial is the vote. The degree is one below the threshold, so the threshold of shares fixes the polynomial.',
      'The numbers are taken modulo two small primes of about 14 bits. Their product is larger than the largest total weight, so a total never wraps around.',
      { fig: 'shamir', cap: 'Set the weight and the option. The value of each curve at zero is the vote.' },
      { h: 'In detail: the message' },
      'A question with 8 options gives 16 numbers: one for each option and each prime. One ciphertext holds 16 such questions. All ballots of a round use the same layout, because the count adds them number by number.',
      'Each number is scaled up before the encryption, so that the noise of the encryption stays far below it. The sum of two encoded messages is the encoding of their sum, because each prime divides the modulus.',
      { h: 'In detail: the sizes' },
      'Each ballot includes one shared part for each ciphertext and one small part for each trustee. [[encryption-3|Module LWE and the parameters]] gives the formulas.',
      { table: { head: ['Part', 'Size'], rows: [
        ['The shared part, one for each ciphertext', '2,048 coefficients, about 12 kB'],
        ['The part of each trustee', '16 coefficients of 6 bytes, about 100 bytes']
      ] } }
    ],
    src: 'Draft 1, sections 1, 3 and 6. Experiment report, section 6.3.'
  },
  {
    id: 'encryption-3', subject: 'encryption', level: 3, short: 'module LWE',
    title: 'How the lattice encryption works',
    gist: 'The encryption is a module LWE encryption, the problem behind ML-KEM, with a larger modulus so that many ciphertexts can add.',
    needs: ['encryption-2'],
    wide: true,
    body: [
      { h: 'What it is' },
      'The encryption of Sumi is module LWE, the hard lattice problem behind ML-KEM, the post-quantum standard. It changes ML-KEM in two ways: many ciphertexts add up, and one ciphertext serves N trustees.',
      { h: 'How a trustee key encrypts and decrypts' },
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
      ] } }
    ],
    src: 'Draft 1, sections 1, 3, 4 and 6, Rationale, open issues 1 and 8. Talk slides "Module LWE here and in ML-KEM" and "The parameters of the design".'
  },

  /* ================================================================ authentication module */
  {
    id: 'plugin-2', subject: 'plugin', level: 2, short: 'interface',
    title: 'What an authentication module gives to the ballot',
    gist: 'An authentication module proves that a voter may vote, and it gives the rest of the system only two public values: the anonymous tag and the hidden weight. So a new rule for who may vote changes only that module.',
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
        'So the hidden weight binds the two proofs. The module can change, and the vote proof, the encryption, the board and the count stay the same.',
        '[[ballot-2|Why a copied proof fails]] shows what happens to a ballot that copies a proof.'
      ] },
      { h: 'What a module specifies' },
      { ul: [
        'The statement of its proof, with the anonymous tag and the hidden weight as its public values.',
        'The rule of its tag: one counted ballot for each tag in a round.',
        'Its parameters, which the [[setup-1|round file]] contains.',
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
    title: 'How the coinholder proof is built',
    gist: 'A separate proof for each note shows how many notes a wallet has. So one recursive proof covers all notes with a fixed size; the price is about 2.2 seconds for each further note on a laptop.',
    needs: ['plugin-2'],
    body: [
      { h: 'The names and values in this proof' },
      'In this view, nk is the nullifier key of the wallet, w is the weight, and c is the hidden weight. `round_id` names the round. `nc_root` is the root of the tree of note commitments at the snapshot, and `nf_root` the root of the tree of spent nullifiers.',
      { ul: [
        'Identifier: `coinholder-1`.',
        'Unit of weight: 12,500,000 zatoshis, 0.125 ZEC.',
        'Largest sum of all weights: 168,000,000 units.',
        'Ballot part: `auth`, the spend authorization, and `proof`, the authentication proof.'
      ] },
      { h: 'What the coinholder proof states' },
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
      { h: 'How one proof covers many notes' },
      'The step circuit checks the proof of the step before, then one note: statements 4 to 7, and the new sum. The state holds the round, the two roots, a hash of the keys, the sum and the last nullifier.',
      'The closing circuit checks the last step, the tag, the spend authority, w and c. Its proof is the authentication proof. The proofs of the steps stay in the wallet.',
      { h: 'What the coinholder proof costs' },
      'On a laptop with 6 threads, the authentication proof takes 3.6 seconds for one note. Each further note adds about 2.2 seconds. It is about 114 kB for each number of notes.',
      'The experiment leaves out the spend authority, and it uses its own hash trees in place of the Orchard trees. Its proof size still moves by about 1 kB.',
      { h: 'The wallet and the private query' },
      'For each note, the proof needs two paths. The wallet has the path in the tree of note commitments in its own wallet data. The path that shows the note is unspent is in the tree of spent nullifiers, which only a node holds.',
      'A nullifier shows which note it spends. So the wallet gets that path with a private query, PIR, private information retrieval: the server answers and does not learn the question.',
      'Each clerk serves these queries. The wallet checks each path against `nf_root`, so the server needs no trust. The wallet sends its queries and its ballot to different clerks.',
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
    gist: 'A network with one entry point can keep a ballot out. So the nodes form a peer-to-peer network in the model of the Bitcoin network: every node can pass on every ballot.',
    needs: ['cast-1'],
    wide: true,
    body: [
      { h: 'What it is' },
      'The network connects the clerks and the trustees of a round. Each node holds the ballots, checks each one and passes it on. A wallet speaks only a small HTTP interface of a clerk, through its relay.',
      { h: 'The two interfaces of a clerk' },
      'The interface for wallets is a small HTTP interface on each clerk that accepts connections. A wallet reaches it through an OHTTP relay or Tor. There it submits a ballot, gets a receipt, a leaf list, the totals and the result, and makes its private queries.',
      'The node protocol runs between clerks and trustees, over TCP with TLS 1.3. A clerk passes a submitted ballot on in the node protocol, as if it came from a peer. A clerk with a Zcash key and a trustee accept no connection, so only the nodes that they connect to reach them.',
      { fig: 'interfacesPlay', cap: 'A wallet reaches a clerk through a relay. The clerks, the clerk with a key and the trustees speak the node protocol.' },
      { h: 'How a ballot moves from node to node' },
      { ol: [
        'The wallet submits its ballot, through its relay, to the interface for wallets of two or more clerks with different operators.',
        'Each node checks both proofs, stores the ballot and answers `stored`.',
        'After a short random delay, the node announces the hash of the ballot to its peers with `inv`.',
        'A peer that lacks the ballot asks for it with `getdata`, and gets the `ballot`.',
        'When a clerk posts a batch root on the board, the wallet asks any clerk for its receipt: the path from its ballot to that root.'
      ] },
      { fig: 'gossip', cap: 'One ballot moves from a wallet to two nodes, message by message.' },
      { h: 'What the network prevents' },
      { ul: [
        'One clerk cannot block a ballot. A wallet sends it to two or more clerks with different operators, and every node passes a valid ballot on.',
        'A peer cannot flood a node. A node accepts a limited number of messages from one connection in a given time. It closes a connection that breaks a rule of the protocol.'
      ] },
      { h: 'The rules of a node' },
      { ul: [
        'A node passes on only valid ballots. It announces a new ballot after a random delay of 0 to 2 seconds.',
        'A node that sees a new [[receipts-1|batch root]] on Zcash asks its peers for the leaf list with `getleaves`. It checks the list against the root and fetches each ballot that it lacks.'
      ] },
      { h: 'In detail: the connections' },
      'Each connection uses TLS 1.3 with the hybrid key exchange `X25519MLKEM768`. It joins X25519 with ML-KEM-768, so the traffic stays secret as long as one of the two holds. A recording of the traffic does not link an address to a ballot later, and it never shows a vote.',
      'Each side sends `hello` first and answers with `helloack`. A node closes a connection with a different round or an unknown version. A node keeps 8 outgoing connections and accepts up to 125.',
      'A trustee has no interface for wallets. Its domain, on a separate web host, serves two static files: its confirmation of the round file and its total. The machine that holds its keys uploads them with an outgoing connection.',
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
    gist: 'A wallet sends each ballot through a relay. The relay sees the IP address and not the ballot, and the first clerk sees the ballot and not the IP address.',
    needs: ['cast-2'],
    body: [
      { h: 'Which parties a wallet can reach' },
      'A wallet connects only to a clerk that accepts connections, and always through a relay, such as Tor or an OHTTP relay.',
      'A wallet cannot connect to a trustee or to a clerk with a Zcash key, because these two accept no connection. They open their own connections to clerks and receive the ballots there.',
      'So a trustee, which holds a decryption key, sees the IP addresses of clerks and never the IP address of a wallet. The same holds for a clerk with a Zcash key, which writes on the board. This protection does not depend on the relay.',
      { h: 'What the relay and the clerk see' },
      'The wallet sends its ballot, and makes each request of the round, through the relay. The relay sees the IP address of the wallet and not the ballot. Each clerk that receives the ballot from the relay sees the ballot, with its anonymous tag, and not the IP address.',
      'To link a ballot to an IP address, the relay and one of the clerks that received the ballot from it must work together. So the wallet uses a relay and clerks with different operators.',
      'Such a link shows a vote only if the threshold of trustees also work together and decrypt single ballots. Then the choice and the weight of the voter at that IP address become known.',
      { h: 'Other limits of the network' },
      'Clerks and trustees pass ballots on by plain announcement: each one announces the hashes of the ballots that it holds to its peers. The relay of the wallet is what hides its IP address.',
      { ul: [
        'A voter with more than one right to vote should send its ballots at different times, so that their timing does not link them.',
        'A party with one right to vote can send many valid ballots with the same tag. Only the first counts, and each node limits its connections and the size of each message.',
        'A wallet that goes offline after it sends does not learn that every clerk dropped its ballot.'
      ] }
    ],
    fig: 'ipPrivacy', cap: 'The relay sees the IP address, and the first clerk sees the ballot. Neither sees both.',
    src: 'Draft 3, section 10, Security and privacy considerations. Talk slide "Information leakage: the remaining cases".'
  },

  /* ================================================================ receipts */
  {
    id: 'receipts-2', subject: 'receipts', level: 2, short: 'records',
    title: 'The records of the clerks on the board',
    gist: 'A ballot does not fit on Zcash, and a list that one party keeps can change in secret. So any party, usually a clerk, posts 32-byte batch roots on Zcash, where nobody can rewrite them.',
    needs: ['receipts-1'],
    body: [
      { h: 'What a record is' },
      'A record is a Zcash transaction that pays `record_amount`, 100 zatoshis, to the address of the round, and that holds one data output. A batch root is one kind of record: one 32-byte hash that covers a batch of ballots. Any party can post one, and the ballots stay off Zcash, with the clerks.',
      { fig: 'leafList', cap: 'The root is on Zcash. The leaf list and the ballots are with the clerks.' },
      { h: 'What the records are for' },
      'Zcash fixes the order and the time of each record, and nobody can rewrite it. So a ballot under a batch root has a public receipt. A reader finds all records of a round with one query for the address of the round.',
      { h: 'How a clerk posts batch roots' },
      { ol: [
        'It receives the ballots from other clerks, on connections that it opens, and checks and stores each valid one.',
        'After a new ballot, or at most 24 blocks after a ballot arrives, it builds a batch root over its new ballots.',
        'It posts the root on the board.',
        'It passes the leaf list on, and each clerk that holds it serves it and a receipt for each ballot under it.'
      ] },
      { fig: 'clerkLogPlay', cap: 'Ballots in, a batch root on Zcash, the leaf list with the clerks.' },
      { h: 'Batching many ballots' },
      'The recommended setting of a clerk is one root for each ballot, so each ballot gets its receipt at once. A clerk never waits more than 24 blocks after a ballot arrives. These are settings of the clerk, and the round file does not hold them.',
      'A clerk that puts many ballots under one root pays for fewer records. [[receipts-3|The cost]] gives the numbers.',
      { h: 'Why a root and not a list of hashes' },
      'With a list of hashes, each reader sees on Zcash every hash. With a root, the leaf list stays with the clerks, so a party can show it to some readers only.',
      'So no decision of Sumi reads the content of a root directly. The [[close-1|certificates]] of the trustees decide which batches count, and they are on Zcash.',
      { fig: 'size', cap: 'To scale: a hash, a memo field and one ballot. Each small square is 512 bytes.' },
      { h: 'A batch root of a wallet' },
      'A wallet that gets no receipt in time can post a batch root over its own ballot. It pays the fee from the shielded pool, so no address of the voter appears.',
      'That batch root counts like any other. The wallet still sends the ballot itself to clerks, so that the clerks pass it on to the trustees.',
      { fig: 'openEntry', cap: 'The wallet posts a batch root over its own ballot and sends the ballot to clerks.' },
      { h: 'The rules of a clerk' },
      { ul: [
        'It includes each valid ballot that it receives, also when other clerks did.',
        'It never puts a ballot that it does not hold, or that is not valid, under its root.',
        'It keeps the ballots and the leaf lists for the retention time of the round.'
      ] },
      { h: 'How anyone reads the records' },
      { ol: [
        'List the transactions to the address of the round.',
        'Keep the records with the right identifier and `confirmations` blocks above them, and keep the batch roots from the open height to the close height.',
        'Get the leaf list of each batch root from the clerks, and check it against the root.',
        'Order everything by position: block height, then place in the block, then place in the leaf list.',
        'A light client reads through two or more lightwalletd servers, because one server can hide a transaction.'
      ] },
      { fig: 'readLogPlay', cap: 'A reader lists the records of the round, checks each leaf list and orders the ballots.' },
      { h: 'In detail: a record' },
      'A record pays `record_amount` to `round_address` and has exactly one `OP_RETURN` output, of about 80 bytes. A certificate part must spend from the board receiver of its trustee, which a Bonsai signature authorizes. Bonsai is a post-quantum signature built from hashes.',
      { table: { head: ['Field of the data', 'Content'], rows: [
        ['Magic value', 'Marks the data of a Sumi record'],
        ['Version', 'The version of the record format'],
        ['Kind', 'Batch root, 0x01, or certificate part, 0x02'],
        ['Application identifier', 'The round of the record'],
        ['Payload', 'One root of 32 bytes, or a part index, a part count and 1 to 38 bytes of a bitmap']
      ] } }
    ],
    fig: 'log', cap: 'One record. Zcash holds 32 bytes for any number of ballots.',
    src: 'Draft 2, sections 1 to 6, Rationale. Draft 3, sections 4 to 6.'
  },
  {
    id: 'receipts-3', subject: 'receipts', level: 2, short: 'costs',
    title: 'What the records of the clerks cost',
    gist: 'A record costs about 0.0005 ZEC, and the party that posts it pays. A clerk that posts one root for each ballot pays one record for each ballot, and a longer wait between roots lowers the cost.',
    needs: ['receipts-2'],
    body: [
      { h: 'The fee of a record' },
      'The fee rule of ZIP 317 counts logical actions, at 5,000 zatoshis each. ZIP 273 counts a post-quantum input by its size: one logical action for each 800 bytes. A Bonsai input of 7,903 bytes counts as 10, and the record as a whole counts as 10.',
      'So a record costs about 0.0005 ZEC, and each trustee pays this for each part of its certificate, which covers 304 batch roots. With the lower fee of 1,000 zatoshis for each action that ZIP 317 also describes, it costs 0.0001 ZEC.',
      { h: 'The cost of a round' },
      'A clerk that posts one root for each ballot pays one record for each ballot: about 0.2 ZEC for 400 voters. For a larger round, a clerk waits longer between roots, and that caps the number of records. A clerk posts no root when it holds no new ballot, so the real cost is often lower.',
      { table: { head: ['Longest wait between roots', 'Batch roots at most in three weeks', 'Largest cost of a clerk'], rows: [
        ['10 minutes', '3,024', 'about 1.5 ZEC'],
        ['1 hour', '504', 'about 0.25 ZEC'],
        ['6 hours', '84', 'about 0.04 ZEC']
      ] } }
    ],
    fig: 'cost', live: true, cap: 'A longer posting window costs less, and the receipt comes later. The round lasts three weeks.',
    src: 'Draft 2, section 7, Rationale. Draft 3, section 13, Rationale.'
  },

  /* ================================================================ close */
  {
    id: 'close-2', subject: 'close', level: 2, short: 'rules',
    title: 'Certificates and the final list: the rules',
    gist: 'After the round, each trustee states on the board which batches it holds in full, so that everyone counts the same ballots.',
    needs: ['close-1'],
    body: [
      { h: 'What a certificate is' },
      'A certificate is the statement of one trustee after the round. It is a bitmap with one bit for each batch root of the round, in the order of the board.',
      'A set bit means that the trustee holds the leaf list of that root and every ballot of it. Everyone reads the same certificates on the board, so everyone counts the same ballots.',
      { h: 'How a batch comes to count' },
      'A batch root counts when at least f + 1 trustees set its bit. The number f is the largest number of trustees that can be dishonest or absent. The round file sets f below half of the trustees. So at least one honest trustee holds each batch that counts.',
      { fig: 'certificate', cap: 'Five trustees, so f is 2 and a batch needs 3 bits. Select a trustee to change it.' },
      { h: 'When the trustees post them' },
      { ol: [
        'The round ends at the close height, and only batch roots at or below it are in the round.',
        'During the round, each trustee receives the ballots from clerks and stores them.',
        'During the close delay of 24 blocks, each trustee reads the batch roots. It asks its peers for each leaf list and ballot that it does not hold yet. A trustee that holds a batch serves it, so the other trustees can get it through the clerks.',
        'In the certificate window of 48 blocks, each trustee posts its certificate.',
        'Each party then builds the final list from the batch roots that count.'
      ] },
      { fig: 'closePlay', cap: 'Each trustee posts its bitmap. A batch that enough trustees hold counts.' },
      { h: 'How anyone builds the final list' },
      { ol: [
        'Take each batch root that counts.',
        'Order the ballots by the position of their batch root on the board, then by their index in the leaf list. A ballot under two roots takes its earliest position.',
        'Leave out each invalid ballot.',
        'For each anonymous tag, keep only the first valid ballot.'
      ] },
      'If no batch root counts, the final list is empty and the round has no result.',
      { fig: 'finalListBuildPlay', cap: 'Batch roots that count, in board order. Invalid ballots go out, and one ballot stays for each tag.' },
      { h: 'A batch with hidden ballots' },
      'A party can post a batch root and hide the ballots under it. No honest trustee can get that batch, so too few trustees set its bit, and the batch does not count. The same ballots still count under other roots, when clerks received them.',
      { fig: 'finalList', cap: 'The party that posted root 5 holds A, B and X. Switch the hiding of X on and off.' },
      { h: 'In detail: the certificate window and the bitmap' },
      { ul: [
        'The certificate window holds the 48 blocks of `cert_window` above the close height plus the close delay. Its last block is the final height.',
        'The bitmap has one bit for each batch root of the round, so R roots need R / 8 bytes, rounded up.',
        'A trustee posts its bitmap in certificate parts. One part holds at most 38 bytes of the bitmap, which covers 304 batch roots.'
      ] },
      { h: 'In detail: which certificate parts count' },
      { ul: [
        'A part counts only if its transaction spends an output of the board receiver of its trustee. For one trustee and one part index, only the first part on the board counts.',
        'A certificate counts only if all of its parts are on the board at the final height. A trustee with a missing part sets no bit.',
        'The final list is fixed when the final height has `confirmations` blocks above it.'
      ] }
    ],
    src: 'Draft 3, sections 8 and 9, Security and privacy considerations. Talk slides "A certificate: one bit for each clerk" and "A list with a hidden ballot does not count".'
  },
  {
    id: 'close-3', subject: 'close', level: 3, short: 'why bits',
    title: 'Why the trustees state what they hold',
    gist: 'If each party posted the root of its full list at the close, one late ballot could split the honest parties. One bit for each fixed batch root avoids this, and the trustees set the bits.',
    needs: ['close-2'],
    body: [
      { h: 'The attack on a closing root' },
      'Suppose that each trustee posted the root of its full list at the close, and the root that most trustees posted gave the final list. A dishonest party then releases one ballot late, to some honest trustees only.',
      'The full lists of the honest trustees differ, and no root gets enough votes. A second round of roots can be split in the same way.',
      'With certificates, a trustee never states a full list. Each batch root is already fixed on the board, and a trustee only says that it holds all of batch r, or nothing. The bits are on the board, so a batch counts for every party or for no party.',
      { h: 'The network assumption' },
      'One assumption about the network is necessary: each ballot that clerks hold reaches the honest trustees within the close delay.',
      'If the delay is too short, an honest trustee does not set the bit of a batch. A full Zcash block space can also delay a certificate. So the round file gives a close delay of 24 blocks and a certificate window of 48 blocks.',
      { h: 'Other designs, and why they lose' },
      { ul: [
        'One record for each ballot, so that each party counts from Zcash alone, does not scale to a large round.',
        'Data availability sampling lets two parties get different answers. A poll is small, about 43 MB for 400 ballots, so each trustee downloads all of it.',
        'A challenge game on Zcash needs a period for answers after each dispute.',
        'A separate chain needs operators for each poll.',
        'One aggregate proof of all ballots is a later option. Then the ballots need not be public, and no party can count them again.'
      ] }
    ],
    fig: 'closingRoot', live: true, cap: 'Clerk 5 holds ballot X and shows it late. Select how many of the four honest clerks get X in time.',
    src: 'Draft 3, Rationale, Security and privacy considerations, open issue 2. Draft 1, Rationale. Talk slide "The attack on a closing root".'
  },

  /* ================================================================ count */
  {
    id: 'count-2', subject: 'count', level: 2, short: 'trustee steps',
    title: 'What a trustee does',
    gist: 'A trustee does four things in a round. It makes its own key and posts a certificate of the batches that it holds. Then it publishes one total with a proof, and it deletes the key.',
    needs: ['count-1'],
    body: [
      'Before the round, a trustee makes its own key for the round. During the round, it receives the ballots from clerks and stores them. After the end of the round, it posts its certificate on the board. Then it computes its total from public data, decrypts only that total and publishes it with a proof. When the result is public, it deletes the key.',
      { fig: 'trustee', cap: 'A trustee makes a key, receives the ballots, then posts its certificate and one total with a proof.' },
      { h: 'The steps after the close' },
      { ol: [
        'During the round, open connections to clerks, and receive, check and store each ballot. Serve what it holds on those connections.',
        'After the close delay, read the batch roots on the board, and ask peers for what it does not hold yet.',
        'Post its certificate on the board in the certificate window.',
        'When the certificates are final, compute the batch roots that count and the final list. Ask peers for each ballot of the final list that it lacks.',
        'Add the ciphertexts, decrypt each total with a decryption proof, and publish the sum at its own domain.'
      ] },
      { fig: 'trusteeStepsPlay', cap: 'Receive the ballots, post the certificate, decrypt only the sum, publish it.' },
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
      'The sum file sits at `https://<domain>/.well-known/zcash-poll/<config_id>/<round_id>/sum`. Clerks fetch it and serve it to wallets. A trustee sends no sum to Zcash and none to the clerks.'
    ],
    src: 'Draft 4, sections 2 to 6, Security and privacy considerations. Draft 3, section 1.'
  },
  {
    id: 'count-3', subject: 'count', level: 3, short: 'noise',
    title: 'Why each total decrypts to one value',
    gist: 'Each ballot adds a little noise to a total. The vote proofs bound it, so a slice of 2^20 ballots still decrypts to one value only.',
    needs: ['count-2', 'encryption-2'],
    body: [
      { h: 'The decryption of a slice' },
      'The counted list is cut into slices of M_S ballots. For slice b, U_b is the sum of the parts u, and X_b,i is the sum of the parts x_i.',
      { formula: 'X_b,i − s_i·U_b = Δ·S_b,i + noise' },
      'Trustee i rounds to the nearest S_b,i. Its sum is the sum over all slices, modulo p_j.',
      { h: 'How large the noise can grow' },
      'The worst noise of a slice is E = M_S·(2·k·d·B² + B). With these values, that is 2^20 · 4,097, about 2^32.',
      'The parameters must make E smaller than half of Δ_j, about 2^33. Then a valid total decrypts to one value only. A voter can pick the worst noise in the allowed range, so the bound uses the worst case.',
      { h: 'What the decryption proof states' },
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
      { h: 'What the checks of the result prevent' },
      'The public inputs of a decryption proof are the public key of the trustee and the encrypted total. A total of any other sum has no valid proof, so it is refused.',
      'To recompute the encrypted totals, a verifier needs every ballot of the final list. It fetches them from the clerks, which serve them.',
      'A wallet reads the result from two or more clerks. If they differ, the wallet shows that fact.'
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
        ['One operator that gets the vote', 'The choice, its pieces and the IP address', 'The relay: the IP address. The first clerk: the encrypted ballot.'],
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
        ['The relay of a wallet', 'The IP address of the wallet, and no ballot', 'The ballot goes to a clerk with a different operator'],
        ['A relay and the first clerk that collude', 'The IP address of an encrypted ballot', 'Two different operators'],
        ['The server of the [[plugin-2|private query]]', 'That a wallet prepares a ballot', 'It cannot read the query or count the notes'],
        ['The [[receipts-1|batch roots]] on Zcash', 'Roughly when a clerk got a ballot', 'One root can cover many ballots'],
        ['A voter that shows its secret', 'How that voter voted', 'Nothing, as today']
      ] } }
    ],
    src: 'Talk slides "Information leakage: today and the new design" and "Information leakage: the remaining cases".'
  },
  {
    id: 'trust-3', subject: 'trust', level: 3, short: 'arguments',
    title: 'Why each guarantee holds, and what it assumes',
    gist: 'Only the trustees are trusted. This page gives the reason that each goal of the board holds, and the assumption about the trustees that it needs.',
    needs: ['trust-2'],
    wide: true,
    body: [
      { h: 'What it is' },
      'This page gives the reason that each goal of the board holds, and the assumption that it needs. Then the same for the trustees and for the snapshot roots.',
      'In this page, f is the largest number of trustees that can be dishonest or absent, and T is the threshold. If more than f trustees are dishonest, they can set the bits of a batch that no honest trustee holds. Then the round has no result.',
      { h: 'The goals of the board' },
      { table: { head: ['Goal of the board', 'Why it holds', 'Assumption'], rows: [
        ['Agreement', 'Each party reads the batch roots and the certificates from the board and applies one rule.', 'None'],
        ['Availability', 'At least f + 1 trustees set the bit of each batch that counts, so an honest trustee holds it and serves it to clerks.', 'At most f dishonest trustees'],
        ['No censorship', 'Each honest trustee receives each batch that clerks hold and sets its bit.', 'Fewer than T trustees work together, and the [[close-3|network assumption]]'],
        ['Conclusion', 'The honest trustees certify the batches that they hold.', 'At most f absent or dishonest trustees'],
        ['No wait', 'The proof of the right to vote is inside the ballot.', 'For the receipt: a clerk posts a root, or the wallet posts its own']
      ] } },
      { h: 'Why the trustees cannot change the result' },
      { ul: [
        'More than f trustees can stop the result. They cannot change it or stop it in secret.',
        'A leaked round key before deletion lets its holder decrypt one share of each ballot.'
      ] },
      'Privacy below the threshold and a correct result rest on the shares and the proofs: [[result-3|why any T sums give the same totals]].',
      { h: 'Why each party computes the snapshot roots' },
      'The chain at one height gives one set of notes and one set of spent notes. Each set has one root. So no party supplies the roots: each trustee and each clerk computes them from its own Zcash node.',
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
      { h: 'The size and the check of a ballot' },
      'A verifier checks one ballot in about 0.42 seconds on 1 thread. The vote proof alone takes 0.21 seconds on 6 threads.',
      { table: { head: ['Size of a ballot', '4 trustees', '7 trustees'], rows: [
        ['Ballot in total', '214 kB', '215 kB'],
        ['Authentication part', '114 kB', '114 kB'],
        ['Vote part: the encrypted vote and its proof', '100 kB', '102 kB']
      ] } },
      { h: 'What the measurement covers and leaves out' },
      'The measurement runs on a [[https://github.com/nikkolasg/halo2/tree/hinoki-recursion-showcase|fork of Hinoki]]. [[https://github.com/zcash/halo2/pull/1021|Hinoki]] is a prover for halo2 that uses only hash functions, and the fork proves circuits full of hashes, and recursion, much more efficiently.',
      { ul: [
        'No number here comes from a phone.',
        'The measurement leaves out the spend authority of the notes and the real note trees of Zcash.',
        'The size of each proof still varies by about 1 kB.',
        'The measured ballot has one question.',
        'No written proof of zero knowledge exists, but both proofs are masked, and tests check this.'
      ] }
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
      'The parameters fix the size and the timing of a round. The round file contains them, so each party uses the same values.',
      { table: { head: ['Parameter', 'Value in the ZIPs'], rows: [
        ['Ballots in one batch root, a setting of a clerk', '1, recommended'],
        ['Longest wait of a clerk before a batch root', '24 blocks, recommended'],
        ['Delay before the certificates', '24 blocks, about 10 minutes'],
        ['Window for the certificates', '48 blocks, about 20 minutes'],
        ['Confirmations', '24 blocks, about 10 minutes']
      ] } },
      { h: 'Deadlines, amounts and the network' },
      { table: { head: ['Parameter', 'Value in the ZIPs'], rows: [
        ['Deadline for the totals of the trustees', '3,456 blocks, about 24 hours'],
        ['Time that a clerk keeps the ballots, `retention`', '103,680 blocks, about 30 days'],
        ['Batch roots in one certificate part', '304'],
        ['Amount of each record, `record_amount`', '100 zatoshis'],
        ['How far below the tip the snapshot is', '100 blocks'],
        ['Key exchange of the network', 'TLS 1.3 with X25519MLKEM768']
      ] } },
      { h: 'Values that wait for a review' },
      { ul: [
        'The parameters of the lattice encryption and of the shares.',
        'The hash, SHA3-256, which the proof system must prove at a low cost.',
        'The key signature on the ring of the encryption.',
        'The verifying keys of the circuits.',
        'The hash of the trees of the coinholder module.',
        'How a hardware wallet signs the hidden weight.',
        'The extra wait of a wallet before it acts on a missing receipt, `post_margin`.',
        'A fallback if the encryption costs too much inside the proof: a hash commitment for each share, with a small encryption.'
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
        x: ['[[https://github.com/nikkolasg/zips/blob/pq-coinholder-polling/zips/draft-nikkolasg-pq-polling-0-index.md|The specifications]] and [[https://github.com/nikkolasg/halo2/tree/hinoki-recursion-showcase|the proof system]] are public. The demo runs a whole poll in your browser.'],
        list: ['Anyone can run a clerk, and several clerks receive each ballot, so no single party can keep a ballot out of the count.', 'No party ever decrypts a single vote. The trustees hold the decryption keys, and each trustee decrypts only its total, a share of the sum over all ballots.', 'Each trustee makes its own key without the other trustees. There is no key ceremony and no trusted setup.', 'A laptop makes a ballot for one coin note in about 4 seconds, and anyone can check a ballot in about 0.4 seconds.'],
        cta: { href: 'demo/', text: 'Try the demo' },
        fig: 'frontPlay' }
    ] },
    { id: 'today', kick: 'The vote today', section: 'today', name: 'How it works today', views: ['today-2'], screens: [
      { t: 'How coin holders vote today', x: ['Today one committee of ten organisations runs every part of the vote. It receives the votes, records them on its own vote chain, and holds the key that decrypts the result.'], fig: 'todayPlay' },
      { t: 'What is wrong with it', olist: ['A vote can be left out, because the key holders also run the vote chain and decide what enters.', 'No separation of duties: one group runs every part.', 'The servers see each choice in clear text, so their operators can drop the votes for one option.', 'Each key holder keeps a long-term key for years, and that key protects its share of every round key. A later break-in at seven of them opens past rounds, and nothing is post-quantum.', 'Nobody can check the set of spent coins, so a faulty set lets the same coins vote two times.', 'Each round needs a joint key ceremony, and seven key holders together can decrypt the weight of any vote.'], fig: 'weakPlay', deeper: ['today-2'] }
    ] },
    { id: 'goals', kick: 'The goals', section: 'new', name: 'The goals', views: ['goals-2'], screens: [
      { t: 'The five goals of the system', list: ['[[cast|Censorship resistant]]. No clerk can keep a valid ballot out of the count, and only the threshold of trustees together can.', '[[encryption|Private]]. No party learns how a person voted, or with how many coins, unless a threshold of the trustees work together.', '[[result|Verifiable]]. Anyone can check each step, from a single ballot to the final result.', '[[pq|Post-quantum]]. The votes, the proofs and the records use schemes that a quantum computer cannot break.', '[[auth|Modular]]. The rule that says who may vote can be replaced, and no other part of the system changes.'], fig: 'goalsPlay', deeper: ['goals-2'] }
    ] },
    { id: 'roles', kick: 'The parties', section: 'new', name: 'The parties', views: ['roles-2'], screens: [
      { t: 'Separate the roles', big: true, p: 'Each goal depends on which party holds what. A party that holds both the ballots and the keys that decrypt them can leave a vote out and read the others.', m: 'Three kinds of parties share the work: the wallets, the clerks and the trustees, and all of them read one board. The clerks hold the ballots but no key. The trustees hold the keys, receive nothing from a voter, and never decrypt a single vote.' },
      { t: 'The wallet', x: ['The first party is the wallet of the voter. The wallet builds the whole ballot, with the proofs that the ballot is valid, on the device of the voter. Then it sends the ballot through a relay, such as Tor or an OHTTP relay, to two or more clerks. The relay hides the IP address of the wallet from the clerks, and no server sees the private data of the vote.'], fig: 'roleWallet' },
      { t: 'Clerks', x: ['A clerk is a program that anyone can run. It receives ballots, checks them, stores them, passes them on to other clerks and serves them to anyone.', 'A clerk that is started with a Zcash key also posts batch roots on the board, which the next screen explains. By default, a clerk with a Zcash key accepts no connection: it opens connections to other clerks and receives the ballots from them. A party that writes on the board, such as a clerk with a key or a trustee, accepts no connection. So its key stays on a machine that accepts no incoming connection.'], fig: 'roleClerk' },
      { t: 'The board', x: ['A voting system needs one public record of the ballots that every party sees in the same order and that no party can change. The voting literature calls it a bulletin board, and this site calls it the board.', 'In Sumi, Zcash is the board. A ballot is too large for a Zcash transaction, so the board holds one hash for each batch of ballots, called a batch root. Any party can post a batch root, and the clerks keep the ballots themselves.'], fig: 'roleBoard' },
      { t: 'Trustees', x: ['The last party is the trustees. A trustee holds a decryption key. During the round, it receives each ballot from a clerk, checks it and stores it, and no wallet can reach it. After the round, it states on the board which batches it holds. Then it decrypts only its total, which is its share of the sum over all ballots.', 'The round file is the public file that sets the rules of one round. The administrators of the round sign it, and it names the trustees.'], fig: 'roleTrustee' },
      { t: 'All the parties together', m: 'The wallet sends its ballot to two or more clerks, and the clerks pass it on. They hold no decryption key, so they cannot read the ballot. More than one clerk has a Zcash key. Each of them gets the ballot from other clerks and posts a batch root that covers the ballot on the board. The path from the ballot to such a root is a receipt of the wallet. The trustees get each ballot from the clerks.', fig: 'rolesPlay', deeper: ['roles-2'] }
    ] },
    { id: 'ballot', kick: 'The ballot', section: 'new', name: 'The ballot', views: ['ballot-2'], screens: [
      { t: 'Put the vote and its proofs in one encrypted ballot', p: 'Today a helper server builds one of the proofs of a vote: the proof that reveals each share of the vote on the vote chain. For that, the wallet sends the server the choice and a secret blinding value.', m: 'The wallet makes one ballot for all questions of the round. The ballot holds the encrypted vote, two proofs and an anonymous tag. The tag is a public value that lets each set of keys count once.', c: 'The price: a ballot is about 214 kB, and its two proofs take most of that space.', fig: 'ballotPlay', deeper: ['ballot-2'] }
    ] },
    { id: 'cast', kick: 'Goal 1, censorship resistant: casting', section: 'new', name: 'Casting', views: ['cast-2'], screens: [
      { t: 'Give each ballot many ways in', p: 'The first goal is that no single party can keep a ballot out. If only one party can receive the ballot, that party can block it.', m: 'A wallet sends the ballot to two or more clerks with different operators, and it asks any clerk for its receipt. If no receipt comes in time, the wallet sends the ballot to other clerks. It can also post a batch root over its own ballot on the board, and it still sends the ballot itself to clerks. That batch root counts like any other.', c: 'The price: a wallet that posts its own batch root pays the fee of that record, about 0.0005 ZEC.', cta: { href: 'demo/', text: 'Cast a ballot in the demo' }, fig: 'castWays' },
      { t: 'Spread each ballot across many clerks', p: 'Any single clerk can drop a ballot.', m: 'Each clerk passes every valid ballot to other clerks, as in the peer-to-peer network of Bitcoin. A clerk sees only an encrypted ballot, so it cannot choose which votes to drop by their content.', c: 'The price: the wallet depends on a relay, such as Tor, to hide its IP address from the clerks.', fig: 'castPlay', deeper: ['cast-2'] }
    ] },
    { id: 'board', kick: 'Goal 1, censorship resistant: the board', section: 'new', name: 'The board', views: ['receipts-2'], screens: [
      { t: 'Use Zcash as the board', big: true, p: 'The ballots now spread across many clerks, so all parties must read the same record of them: the board. Today the board is a separate vote chain, and the committee that holds the decryption key runs it.', m: 'In Sumi, Zcash is the board. Each record is a transparent Zcash transaction that pays a small amount to the address of the round, which the round file names. Zcash puts all transactions in one order and gives each one a block height. After enough confirmations, nobody can change a past block. So the vote needs no chain of its own.' },
      { t: 'Put only a hash of the ballots on the board', p: 'A record on Zcash is small. A ballot is about 214 kB, but the data output of a Zcash transaction holds only about 80 bytes.', m: 'A batch root on the board is one 32-byte hash that covers many ballots. Any party can post one, and a clerk that runs with a Zcash key posts one for the ballots that it receives.', c: 'The price: a hash proves that a ballot existed, but nobody can count a hash.', fig: 'boardChain' },
      { t: 'Let the clerks keep the ballots available', p: 'So some party must keep the ballots. Each party that computes the result needs every ballot of the count.', m: 'A data availability layer is a set of parties that keeps data available to anyone. Here it is every clerk that runs: each clerk keeps each valid ballot that it receives and serves it to anyone.', c: 'The price: one clerk alone can lose a ballot, so the trustees also receive and keep each batch, and serve it to the clerks that they connect to.', fig: 'receiptsPlay', deeper: ['receipts-2'] }
    ] },
    { id: 'agree', kick: 'Goal 1, censorship resistant: agreement', section: 'new', name: 'Agreement', views: ['close-2'], screens: [
      { t: 'Count each batch that enough trustees hold', p: 'Two clerks can hold different ballots, and a batch root is useless if nobody can get its ballots. All parties must agree on which batches are available, or they count different ballots.', m: 'After the round, each trustee posts a certificate on the board: one bit for each batch root, set when it holds that whole batch. A batch counts when more trustees hold it than the round file allows to be dishonest, so at least one honest trustee holds it.', c: 'The price: each trustee pays for its certificate, about 0.0005 ZEC for each part of 304 batch roots.', fig: 'closePlay', deeper: ['close-2'] }
    ] },
    { id: 'inputs', kick: 'Goal 1, censorship resistant: who may vote', section: 'new', name: 'Who may vote', views: [], screens: [
      { t: 'Let each party compute who may vote, from Zcash', p: 'One more input decides the vote: the set of notes that were spent before the snapshot, a fixed block height. A note that existed at the snapshot and is not in this set may vote. Today one party computes this set, and everyone must trust that party.', m: 'In Sumi no party is trusted for this set. Each trustee and each clerk can compute it from its own Zcash node, and all of them get the same value.', fig: 'inputsPlay' }
    ] },
    { id: 'encryption', kick: 'Goal 2, private: encryption', section: 'new', name: 'Encryption', views: ['encryption-2'], screens: [
      { t: 'Add up the votes while they are encrypted', p: 'The second goal is that no party sees a choice or a weight. But whoever can decrypt a single vote learns how a person voted.', m: 'The wallet puts the weight on the chosen option and zero on the others. It splits this vote into one share for each trustee and encrypts the shares with a lattice encryption. Anyone can add encrypted votes, and only sums are ever decrypted.', c: 'The price: each ballot holds about 12 kB of ciphertext, and the noise of the encryption limits one decryption to about a million ballots.', fig: 'encAddPlay' }
    ] },
    { id: 'trustees', kick: 'Goal 2, private: the trustees', section: 'new', name: 'The trustees', views: ['setup-2', 'count-2'], screens: [
      { t: 'Keep each trustee isolated', p: 'Only sums are decrypted, and a decryption needs keys. Today all key holders must take part in one key ceremony, so a round waits for every key holder.', m: 'Each trustee makes its own key for the round, and there is no key ceremony. A trustee exchanges no message with a different trustee and accepts no incoming connection. It opens connections to clerks and receives the ballots from them.', c: 'The price: each ballot holds one share for each trustee, about 100 bytes for each trustee and each question.', fig: 'isolatedPlay', deeper: ['setup-2'] },
      { t: 'Give each trustee its own share of each vote', big: true, p: 'With no common key, the trustees must still decrypt parts of the same votes, and the parts must fit together.', m: 'The wallet gives each trustee its own share of the vote, encrypted to the key of that trustee. The vote proof shows that the shares lie on one polynomial, so any threshold of totals gives the same result.' },
      { t: 'Decrypt only sums, never a single vote', p: 'Each trustee now holds a key. A trustee that decrypts one ballot learns one vote.', m: 'Each trustee adds up its encrypted shares of all ballots, decrypts only that sum, and publishes it as its total, with a proof.', fig: 'countPlay', deeper: ['count-2'] }
    ] },
    { id: 'result', kick: 'Goal 3, verifiable: the checks', section: 'new', name: 'Verifiable', views: ['result-2'], screens: [
      { t: 'Check each step, from the ballot to the result', p: 'The third goal is that anyone can check each step. A step that only one party can check must be trusted.', m: 'Two steps come with a proof, and the third needs none. Each ballot proves that its encrypted vote uses the right weight on one option, which is called verifiable encryption. Each total of a trustee comes with a decryption proof. Anyone computes the final result from these totals.', fig: 'verifyPlay' },
      { t: 'Make the sum public, and tie each total to it', p: 'Each trustee publishes its own total, so each total must be right. A trustee could publish a false total, or the total of a different set of ballots.', m: 'The counted list holds the first valid ballot for each tag in the batches that count, and it is public. Anyone adds the encrypted ballots of that list. Each total comes with a decryption proof for exactly that sum.', c: 'The price: a party that checks a total needs every counted ballot, so the ballots must stay available.', fig: 'encCheckPlay', deeper: ['encryption-2'] },
      { t: 'Let anyone compute the result', p: 'Each total is now public and checked. But if only one party combines the totals, everyone must trust that party, and its absence stops the vote.', m: 'Any party takes the threshold number of valid totals and combines them by interpolation into the result. The round file sets this threshold. If a trustee is absent, the result still comes.', fig: 'resultPlay', deeper: ['result-2'] }
    ] },
    { id: 'pq', kick: 'Goal 4, post-quantum', section: 'new', name: 'Post-quantum', views: [], screens: [
      { t: 'Use only post-quantum methods for what is recorded', fig: 'pqPlay', p: 'The fourth goal is that a vote recorded today stays secret. A quantum computer can break an encryption that uses elliptic curves.', m: 'The votes use a lattice encryption, the proofs use only hash functions, and each record on the board has a post-quantum signature, Bonsai.', c: 'The price: post-quantum proofs are large, about 200 kB for each ballot.' , deeper: ['goals-3'] }
    ] },
    { id: 'auth', kick: 'Goal 5, modular: authentication', section: 'new', name: 'Authentication', views: ['plugin-2'], screens: [
      { t: 'Separate authentication from voting', big: true, p: 'The fifth goal is that the rule for who may vote can be replaced, and no other part of the system changes. That fails if the proof of the vote reads the secret of the voter directly: each new rule then needs a new proof of the vote.', m: 'The authentication proof gives two public values. The first is an anonymous tag, computed from the secret of the voter and the round. The second is the hidden weight. The hidden weight is a commitment to the weight of the voter, for coins the value of its unspent notes: it fixes the weight and does not show it. The vote proof only shows that the voter can open the hidden weight, and that the encrypted vote uses that weight.', c: 'So the secret can be the key of Zcash notes, or the secret of an account of a person on a forum, and the vote proof stays the same.', deeper: ['plugin-2'] },
      { t: 'Prove the right to vote and vote in the same ballot', p: 'Today a voter first registers, and then votes in a second message, so the two messages are linked in time.', m: 'There is no registration step. The proof of the right to vote is part of the ballot, next to the encrypted vote, and this part can be replaced.', fig: 'authFlow', deeper: ['plugin-2'] }
    ] },
    { id: 'guarantees', kick: 'The guarantees', section: 'new', name: 'Guarantees', views: [], screens: [
      { t: 'What a strong vote must guarantee', checks: [
        { n: 'Only coin holders vote', k: 'Eligibility', how: 'Each ballot holds a proof that the voter owned unspent coins at the snapshot. Anyone can check it, and it does not show which coins.', un: 'A quantum computer can forge this proof. It then adds a false weight, but it reads no vote.' },
        { n: 'Each coin counts once', k: 'Uniqueness', how: 'A set of keys gives one anonymous tag for each round. Only the first valid ballot with a tag counts.', un: 'A quantum computer forges the proof of coin ownership, or every program that computes the set of spent coins has the same fault.' },
        { n: 'Nobody can keep your ballot out', k: 'Censorship resistance', how: 'Several clerks receive each ballot, and a wallet can post its own batch root on Zcash. A clerk cannot read a ballot, so it cannot choose one by its vote.', un: 'The threshold of trustees work together, or no clerk that holds your ballot passes it on before the round closes.' },
        { n: 'You can check that your ballot is recorded', k: 'Recorded as cast', how: 'Your wallet gets a receipt, which proves that your ballot is under a batch root on Zcash. After the close, your wallet can also check that your ballot is in the list of ballots that count.', un: 'Your wallet stays offline after it sends the ballot. The ballot can still count, but you do not see a problem.' },
        { n: 'Anyone can check the result', k: 'Universal verifiability', how: 'The ballots, the list of ballots that count and the totals are public. Any computer can check every proof and compute the result again.', un: 'More trustees are dishonest than the round file allows, and they hold back ballots.' },
        { n: 'Trustees cannot change the result', k: 'Correct tally', how: 'Each total comes with a proof that it is the right sum of the ballots that count. A false total is refused, even if all trustees are dishonest.', un: 'Someone finds a way to make a false proof that passes the check.' },
        { n: 'Nobody knows the result early', k: 'Fairness', how: 'A total that one trustee decrypts early shows nothing about the result. The rules tell each trustee to decrypt only after the round closes.', un: 'The threshold of trustees break this rule together.' },
        { n: 'The result comes even if a trustee fails', k: 'Robustness', how: 'Any threshold of the trustees gives the same result, for example three of four.', un: 'More trustees fail than the round file allows.' },
        { n: 'Nobody can copy or change your vote', k: 'Ballot independence', how: 'The proofs of a ballot need a secret that only your wallet has. A copy of the whole ballot is the same ballot, and it counts once.', un: 'Someone can alter a proof without that secret. The proof system is built to prevent this, but nobody has written the mathematical proof yet.' }
      ] },
      { t: 'What a private vote must guarantee', checks: [
        { n: 'Nobody learns how you voted', k: 'Ballot secrecy', how: 'The ballot is encrypted, and only sums over all ballots are decrypted.', un: 'The threshold of trustees work together. With very few voters, the result itself can also show a vote, as in any poll.' },
        { n: 'Nobody learns how many coins you hold', k: 'Hidden weight', how: 'The ballot holds the weight in hidden form, and the proofs show that the vote uses exactly this weight.', un: 'The threshold of trustees work together. Also, the time that your wallet needs grows with the number of your coin notes, and a person who watches the wallet can see that time.' },
        { n: 'Your ballot does not name you', k: 'Anonymity', how: 'A ballot holds an anonymous tag and no address, no key and no coin.', un: 'Someone has the full viewing key of your wallet. They can then find your ballot, but they cannot read it.' },
        { n: 'Your votes in two rounds cannot be linked', k: 'Unlinkability', how: 'The tag and the secret values are new in each round.', un: 'Someone has the full viewing key of your wallet.' },
        { n: 'Nobody sees which questions you skipped', k: 'Hidden abstention', how: 'A skipped question looks like an answered one, because it is encrypted in the same way.', un: 'The threshold of trustees work together.' },
        { n: 'No trustee links your ballot to your network address', k: 'Network privacy', how: 'A trustee accepts no ballot from a wallet. It receives the ballots from clerks.', un: 'Your wallet uses no relay such as Tor, and the clerk that receives your ballot gives your address to a trustee. One operator can run both.' },
        { n: 'A future quantum computer cannot open your vote', k: 'Post-quantum secrecy', how: 'The votes use lattice encryption, for which no quantum attack is known. So ballots that someone records today stay secret.', un: 'Someone finds an attack on this encryption or on its parameters.' },
        { n: 'A later break-in opens no past vote', k: 'Deleted keys', how: 'Each trustee makes a new key for each round and deletes it after the round.', un: 'The threshold of trustees keep their keys. Nobody can check from outside that a key was deleted.' }
      ], deeper: ['trust-2'] },
      { t: 'What Sumi does not guarantee', checks: [
        { no: true, n: 'It does not stop vote buying', k: 'Receipt freeness', how: 'A voter can show the secret values of a ballot to a buyer, and so prove the vote.' },
        { no: true, n: 'It does not protect a voter who is forced', k: 'Coercion resistance', how: 'A person who watches you vote sees your vote, and you cannot replace the ballot later.' },
        { no: true, n: 'It does not detect a dishonest wallet', k: 'Cast as intended', how: 'The proofs show that a ballot is valid. They do not show that the wallet encrypted the option that you chose, so you trust your wallet.' },
        { no: true, n: 'The right to vote is not post-quantum yet', k: 'Post-quantum eligibility', how: 'The keys of Zcash coins use elliptic curves, so the proof of coin ownership does too.' },
        { no: true, n: 'Nobody has audited it yet', k: 'Independent review', how: 'The proof system and the parameters of the encryption still need a review by other cryptographers.' }
      ], deeper: ['trust-3'] }
    ] },
    { id: 'trust', kick: 'What we trust', section: 'new', name: 'What we trust', views: ['trust-2'], screens: [
      { t: 'What the trustees are trusted for', x: ['Only the trustees are trusted, and no clerk is trusted.'], list: ['Nobody reads a single vote, unless the threshold of trustees work together.', 'A ballot that clerks hold under a batch root is counted, unless the threshold of trustees work together.', 'Each counted ballot stays available, unless more trustees are dishonest than the round file allows.', 'The round has a result, unless more trustees fail than the round file allows.', 'The administrators of a round choose the trustees and sign the round file, so a voter also trusts that choice.'], fig: 'trustTrustees', deeper: ['trust-2'] },
      { t: 'Why no clerk is trusted', x: ['A wallet can always go around a clerk with a Zcash key. It sends its ballot to more than one clerk, and anyone can run a clerk with a key. The wallet can also post its own batch root. So no clerk is trusted to put a ballot on the board.', 'No single clerk is trusted to keep the ballots either. Anyone can run a clerk, so the design assumes that enough clerks hold each ballot.', 'A clerk that drops a ballot cannot choose it by its content. A ballot is encrypted and its tag is anonymous, so a clerk cannot tell who sent it or which option it holds.'], fig: 'trustClerks', deeper: ['trust-2'] }
    ] },
    { id: 'cost', kick: 'The cost', section: 'new', name: 'The cost', views: ['receipts-3'], screens: [
      { t: 'Let the party that posts a record pay for it', p: 'Each record on Zcash pays a fee, and someone must pay it. A fee for each voter puts a price on a vote.', m: 'The party that posts a batch root pays its fee, about 0.0005 ZEC, and nobody has a duty to post. A clerk that posts one root for each ballot pays about 0.2 ZEC for 400 voters. A voter pays nothing, unless its wallet posts its own batch root. Each trustee pays about 0.0005 ZEC for each part of its certificate.', fig: 'costPlay', deeper: ['receipts-3'] }
    ] },
    { id: 'status', kick: 'Benchmarks and links', section: 'new', name: 'Benchmarks and links', views: ['status-2'], screens: [
      { t: 'What is measured', x: ['Last come the measurements. On a laptop with 6 threads, a wallet with one note makes a ballot in about 3.8 seconds. Each further note adds about 2 seconds. Anyone can check a ballot, with any number of notes, in about 0.42 seconds.'], fig: 'statusPlay', deeper: ['status-2'] },
      { t: 'Specifications and code', big: true, x: ['Six [[https://github.com/nikkolasg/zips/blob/pq-coinholder-polling/zips/draft-nikkolasg-pq-polling-0-index.md|ZIPs]] specify the system. The code is in progress.'], list: ['The proof system is a [[https://github.com/nikkolasg/halo2/tree/hinoki-recursion-showcase|fork of Hinoki]] ([[https://hackmd.io/@nikkolasg/r14Qu4OxQe|overview]]).', '[[https://github.com/nikkolasg/zips/blob/pq-coinholder-polling/zips/draft-nikkolasg-pq-polling-1-voting-layer.md|1. The ballot, the encryption and the count]]', '[[https://github.com/nikkolasg/zips/blob/pq-coinholder-polling/zips/draft-nikkolasg-pq-polling-2-log-on-zcash.md|2. A public log on Zcash]]', '[[https://github.com/nikkolasg/zips/blob/pq-coinholder-polling/zips/draft-nikkolasg-pq-polling-3-board.md|3. The board: clerks and certificates]]', '[[https://github.com/nikkolasg/zips/blob/pq-coinholder-polling/zips/draft-nikkolasg-pq-polling-4-trustee-operation.md|4. The trustees]]', '[[https://github.com/nikkolasg/zips/blob/pq-coinholder-polling/zips/draft-nikkolasg-pq-polling-5-coinholder-plugin.md|5. The authentication of coin holders]]', '[[https://github.com/nikkolasg/zips/blob/pq-coinholder-polling/zips/draft-nikkolasg-pq-polling-6-network.md|6. The network]]'] }
    ] }
  ];

  /* Each view: the concept it belongs to, its parent view (for a technical view), its address and its short name. */
  var viewMeta = {
    'today-2': { concept: 'today', slug: 'weak-points', name: 'Weak points' },
    'goals-2': { concept: 'goals', slug: 'requirements', name: 'Requirements', title: 'The five goals in detail' },
    'goals-3': { concept: 'goals', parent: 'goals-2', slug: 'post-quantum', name: 'Post-quantum parts' },
    'roles-2': { concept: 'roles', slug: 'duties', name: 'Duties of each role' },
    'ballot-2': { concept: 'ballot', slug: 'format', name: 'Format of a ballot', title: 'How a ballot is made and checked' },
    'ballot-3': { concept: 'ballot', parent: 'ballot-2', slug: 'vote-statement', name: 'Vote statement', title: 'What the vote proof shows' },
    'encryption-2': { concept: 'encryption', slug: 'encoding', name: 'Shares and ciphertexts', title: 'How a vote is split and encrypted' },
    'encryption-3': { concept: 'encryption', parent: 'encryption-2', slug: 'module-lwe', name: 'Module LWE', title: 'How the lattice encryption works' },
    'plugin-2': { concept: 'auth', slug: 'interface', name: 'Authentication interface', title: 'What an authentication module gives to the ballot' },
    'plugin-3': { concept: 'auth', parent: 'plugin-2', slug: 'coinholder-proof', name: 'Coinholder proof', title: 'How the coinholder proof is built' },
    'cast-2': { concept: 'cast', slug: 'network', name: 'Network', title: 'How the network passes a ballot on' },
    'cast-3': { concept: 'cast', parent: 'cast-2', slug: 'privacy', name: 'Network privacy' },
    'receipts-2': { concept: 'board', slug: 'log', name: 'Records on the board', title: 'The records of the clerks on the board' },
    'receipts-3': { concept: 'cost', slug: 'costs', name: 'Costs', title: 'What the records of the clerks cost' },
    'close-2': { concept: 'agree', slug: 'certificates', name: 'Certificates', title: 'How the trustees fix the final list' },
    'close-3': { concept: 'agree', parent: 'close-2', slug: 'why', name: 'Why certificates', title: 'Why the trustees state what they hold' },
    'setup-2': { concept: 'trustees', slug: 'round-file', name: 'Round file and keys', title: 'The round file: who writes it, and what it prevents' },
    'setup-3': { concept: 'trustees', parent: 'setup-2', slug: 'key-signature', name: 'Key signature', title: 'What the checks of the setup stop' },
    'count-2': { concept: 'trustees', slug: 'steps', name: 'Trustee steps', title: 'What a trustee does' },
    'count-3': { concept: 'trustees', parent: 'count-2', slug: 'noise', name: 'Decryption proof', title: 'Why each total decrypts to one value' },
    'result-2': { concept: 'result', slug: 'steps', name: 'Computing the result' },
    'result-3': { concept: 'result', parent: 'result-2', slug: 'interpolation', name: 'Interpolation' },
    'trust-2': { concept: 'trust', slug: 'leaks', name: 'Who learns what' },
    'trust-3': { concept: 'trust', parent: 'trust-2', slug: 'arguments', name: 'Arguments', title: 'Why each guarantee holds, and what it assumes' },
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
    { k: 'binding', re: '\\bhidden weights?\\b', page: 'ballot-2', name: 'Hidden weight', def: 'The hidden weight is a commitment to the weight of the voter. It fixes the weight and does not show it, because it is a hash of the weight and a random secret. The authentication proof outputs it, and the vote proof uses it.' },
    { k: 'auth-proof', re: '\\bauthentication proofs?\\b', page: 'auth', name: 'Authentication proof', def: 'The authentication proof is the proof in a ballot that shows that the voter may vote. It outputs two public values: the anonymous tag and the hidden weight.' },
    { k: 'vote-proof', re: '\\bvote proofs?\\b', page: 'ballot', name: 'Vote proof', def: 'The vote proof is the proof in a ballot that shows that the encrypted vote is valid and uses the right weight.' },
    { k: 'decryption-proof', re: '\\bdecryption proofs?\\b', page: 'trustees#2', name: 'Decryption proof', def: 'The decryption proof is the proof that a trustee publishes with its total. It shows that the total is the correct decryption of the public sum.' },
    { k: 'key-signature', re: '\\bkey signatures?\\b', page: 'setup-2', name: 'Key signature', def: 'The key signature is a signature that each trustee makes with its round key. It proves that the trustee knows its secret key.' },
    { k: 'round-file', re: '\\bround files?\\b', page: 'trustees', name: 'Round file', def: 'The round file is the public file that sets the rules of one round, and the administrators of the round sign it. It names the questions, the start and end heights, the snapshot, the address of the round, the threshold, and the trustees with the key and the board receiver of each. It names no clerk.' },
    { k: 'round-key', re: '\\bround keys?\\b', page: 'trustees', name: 'Round key', def: 'The round key is the key that a trustee makes for one round only, without the other trustees. Its public part is in the round file.' },
    { k: 'batch-rule', re: '\\bbatch rule\\b', page: 'receipts-2', name: 'Batch rule', def: 'The batch rule is a setting of a clerk that posts batch roots. The recommended setting is one root for each ballot, and never later than 24 blocks after a ballot arrives. A clerk can also put many ballots under one root, which costs less.' },
    { k: 'batch-root', re: '\\bbatch roots?\\b', page: 'board#2', name: 'Batch root', def: 'A batch root is a record on the board: one hash that covers a batch of ballots. Any party can post one, and a wallet can post one over its own ballot.' },
    { k: 'leaf-list', re: '\\bleaf lists?\\b', page: 'receipts-2', name: 'Leaf list', def: 'The leaf list is the list of the ballot hashes under one batch root. The clerk gives it to the network.' },
    { k: 'final-list', re: '\\bfinal list\\b', page: 'agree', name: 'Final list', def: 'The final list is the list of the ballots under the batch roots that count, in the order of the board.' },
    { k: 'counted-list', re: '\\bcounted list\\b', page: 'ballot-2', name: 'Counted list', def: 'The counted list is the final list without the invalid ballots, and with only the first ballot for each tag.' },
    { k: 'close-delay', re: '\\bclose delay\\b', page: 'close-2', name: 'Close delay', def: 'The close delay is the wait of 24 blocks after the close height, before the trustees post their certificates.' },
    { k: 'certificate', re: '\\bcertificates?\\b', page: 'agree', name: 'Certificate', def: 'A certificate is the statement that a trustee posts on the board after the round. It holds one bit for each batch root, and a set bit means that the trustee holds every ballot of that batch.' },
    { k: 'share-moduli', re: '\\bshare modul(?:i|us)\\b', page: 'encryption-2', name: 'Share moduli', def: 'The share moduli are the primes p_j modulo which the shares are computed. Sumi uses two primes of about 14 bits.' },
    { k: 'scale', re: '\\bscale factor\\b', page: 'encryption-2', name: 'Scale factor', def: 'The scale factor Δ = q / p is the factor that lifts a share above the noise of the encryption. Here q is the modulus of the encryption and p is a share modulus.' },
    { k: 'ciphertext', re: '\\bciphertexts?\\b', page: 'encryption-2', name: 'Ciphertext', def: 'A ciphertext is one encrypted message. It has one part that all trustees share, and one small part for each trustee.' },
    { k: 'mlkem', re: '\\bML-KEM\\b', page: 'encryption', name: 'ML-KEM', def: 'ML-KEM is a standard for post-quantum encryption. The encryption of Sumi uses the same hard problem, module LWE.', cs: true },
    { k: 'slice', re: '\\bslices?\\b', page: 'count-2', name: 'Slice', def: 'A slice is a part of the counted list, of at most 2^20 ballots, that a trustee decrypts in one step.' },
    { k: 'nullifier', re: '\\bnullifiers?\\b', page: 'plugin-2', name: 'Nullifier', def: 'A nullifier is the public value that a spent Zcash note leaves on the Zcash chain.' },
    { k: 'pir', re: '\\b(?:PIR|private quer(?:y|ies))\\b', page: 'plugin-3', name: 'Private query', def: 'Private information retrieval, or PIR, lets a wallet get one path from a server, and the server does not learn which path.' },
    { k: 'zk', re: '\\bzero knowledge\\b', page: 'ballot-2', name: 'Zero knowledge', def: 'A proof is zero knowledge when it shows that its statement is true, and nothing more.' },
    { k: 'malleable', re: '\\bnon-malleable\\b', page: 'ballot-3', name: 'Non-malleable', def: 'A proof is non-malleable when nobody can change it into a different valid proof.' },
    { k: 'bonsai', re: '\\bBonsai\\b', page: 'receipts-2', name: 'Bonsai', def: 'Bonsai is a post-quantum, hash-based signature for transparent Zcash outputs, specified by ZIP 273 and ZIP 274.', cs: true },
    { k: 'suite', re: '\\bsuites?\\b', page: 'setup-2', name: 'Suite', def: 'The suite is the named set of choices of a round: the hash, the encryption, the proof system, the record format and the authentication module.' },
    { k: 'confirmations', re: '\\bconfirmations\\b', page: 'receipts-2', name: 'Confirmations', def: 'The confirmations are the number of blocks above a record before the record counts: 24 blocks.' },
    { k: 'tag', re: '\\btags?\\b', page: 'ballot', name: 'Anonymous tag', def: 'The anonymous tag is a public value of a ballot. The wallet computes it from the secret of the voter and the round. Only the first ballot with a given tag counts.' },
    { k: 'clerk', re: '\\bclerks?\\b', page: 'roles#3', name: 'Clerk', def: 'A clerk is a program that anyone can run. It receives ballots, checks them, stores them, passes them on to other clerks and serves them to anyone. A clerk that runs with a Zcash key also posts batch roots on the board, and by default it accepts no connection.' },
    { k: 'trustee', re: '\\btrustees?\\b', page: 'roles#5', name: 'Trustee', def: 'A trustee holds a decryption key that it makes for one round. During the round it receives the ballots from clerks, and no wallet can reach it. After the round, it posts a certificate of the batches that it holds, and it decrypts only its own total.' },
    { k: 'threshold', re: '\\b(?:threshold|T)\\b', page: 'result', name: 'Threshold T', def: 'The threshold T is the number of trustee totals that the result needs. With N trustees, at most f of them can be dishonest or absent, f is less than N / 2, and T = N − f.', cs: true },
    { k: 'snapshot', re: '\\bsnapshot\\b', page: 'plugin-2', name: 'Snapshot', def: 'The snapshot is the Zcash block height that fixes which notes may vote in a round.' },
    { k: 'close', re: '\\b(?:the close|close height)\\b', page: 'agree', name: 'The close', def: 'The close is the block height at which the round ends. Only batch roots at or below it count.' },
    { k: 'hinoki', re: '\\bHinoki\\b', page: 'status', name: 'Hinoki', def: 'Hinoki is a prover for halo2 circuits that uses only hash functions, in place of the curve-based commitments of halo2.', cs: true },
    { k: 'board-receiver', re: '\\bboard receivers?\\b', page: 'setup-2', name: 'Board receiver', def: 'The board receiver of a trustee is a transparent Zcash receiver with its Bonsai key data. Each certificate part of that trustee spends from it and pays to the address of the round.' },
    { k: 'counts-root', re: '\\bbatch roots? that counts?\\b', page: 'agree', name: 'Batch root that counts', def: 'A batch root counts when more trustees set its bit than can be dishonest, so at least one honest trustee holds its batch.' },
    { k: 'relay', re: '\\brelays?\\b', page: 'cast-3', name: 'Relay', def: 'A relay, such as Tor or an OHTTP relay, passes a message on and hides the IP address of the sender. A wallet sends each ballot through a relay, so no clerk sees its IP address.' },
    { k: 'board', re: '\\bthe board\\b', page: 'roles#4', name: 'The board', def: 'A voting system needs one public record of the ballots that every party sees in the same order and that no party can change. The voting literature calls it a bulletin board, and this site calls it the board. In Sumi, Zcash is the board.' }
  ];

  /* Old addresses that still open the same page. */
  var oldRoutes = { '#/board/costs': 'receipts-3' };

  var graph = { sections: sections, concepts: concepts, viewMeta: viewMeta, alias: alias, terms: terms, pages: pages, oldRoutes: oldRoutes };
  if (typeof window !== 'undefined') window.SUMI_GRAPH = graph;
  if (typeof module !== 'undefined' && module.exports) module.exports = graph;
})();
