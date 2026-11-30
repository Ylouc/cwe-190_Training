"use strict";
/* =====================================================================
   Ambassador Sprint — learning content (bilingual {en,fr} objects).
   Rendered by act0.js / act1.js through SPRINT_I18N.pick().
   NO solution, NO risk score, NO verdict here: those live in answers.json
   (facilitator-only, outside git).
   ===================================================================== */
(function (root) {
  /* shared wrap arithmetic (loaded before this file in the browser) */
  const M = (typeof window !== "undefined" && window.SPRINT_MATH)
    || (typeof require === "function" ? require("./math.js") : null);

  /* =================================================================
     Act 0 — M0 : the incident (4 screens)
     Values checked: 215 × 9 999 999 = 2 149 999 785 cents
                     → stored −2 144 967 511 (−21 449 675.11 €)
                     expected +21 499 997.85 € · gap = exactly 2^32 cents
     ================================================================= */
  const STORY = [
    {
      k: { en: "Friday, 4:12 pm", fr: "Vendredi, 16 h 12" },
      title: { en: "The credit-note CSV lands", fr: "Le CSV des avoirs arrive" },
      html: {
        en: "<p>The payments service processes <b>hundreds of credit notes a day</b>: a CSV, two columns, one write to the database. Everything is calm.</p>"
          + "<table class='csvt'><tr><th>Client</th><th>quantity</th><th>unitPriceCents</th></tr>"
          + "<tr><td>ACME-11</td><td>84</td><td>2 450 000</td></tr>"
          + "<tr><td>DELTA-7</td><td>12</td><td>1 500 000</td></tr>"
          + "<tr><td>NORTE-3</td><td class='hotrow'>215</td><td class='hotrow'>9 999 999</td></tr></table>"
          + "<p>Look at the last row: <b>215 units at €99 999.99</b>. Expected: 215 × 9 999 999 = <b>2 149 999 785 cents</b>. The service processes the file like any other…</p>",
        fr: "<p>Le service de paiements traite <b>des centaines d'avoirs par jour</b> : un CSV, deux colonnes, une écriture en base. Tout est calme.</p>"
          + "<table class='csvt'><tr><th>Client</th><th>quantité</th><th>prixUnitCent</th></tr>"
          + "<tr><td>ACME-11</td><td>84</td><td>2 450 000</td></tr>"
          + "<tr><td>DELTA-7</td><td>12</td><td>1 500 000</td></tr>"
          + "<tr><td>NORTE-3</td><td class='hotrow'>215</td><td class='hotrow'>9 999 999</td></tr></table>"
          + "<p>Regardez la dernière ligne : <b>215 unités à 99 999,99 €</b>. Attendu : 215 × 9 999 999 = <b>2 149 999 785 centimes</b>. Le service traite le fichier comme un autre…</p>"
      }
    },
    {
      k: { en: "4:12:04 pm", fr: "16 h 12 min 04 s" },
      title: { en: "The code in production", fr: "Le code en production" },
      html: {
        en: "<p>The amount computation, in <b>CreditNoteBatcher.java</b> (payments-core module):</p>"
          + "<div class='snip'>138  int unitPriceCents = priceService.centsFor(line.getSku());\n"
          + "139  int quantity = line.getQuantity();      <span class='hot'>// CSV input, no max check</span>\n"
          + "142  int totalCents = <span class='hot'>quantity * unitPriceCents;</span>   <span class='hot'>// int × int → 32-bit register</span>\n"
          + "144  creditRepo.save(creditFor(line, <span class='hot'>totalCents</span>));  <span class='hot'>// written to the DB</span></div>"
          + "<p>Two <b>int</b>s, one multiplication, one write. Nothing exotic — ordinary code, read thousands of times a year.</p>"
          + "<div class='backlog'>🎫 <div><b>AL-1042 — “Integer overflow on the credit-note amount”</b> has been sleeping in your backlog for <b>8 months</b>. The scanner was right. Nobody translated the alert into risk yet — that's exactly the ambassador's job{{BACKLOG}}.</div></div>",
        fr: "<p>Le calcul du montant, dans <b>CreditNoteBatcher.java</b> (module payments-core) :</p>"
          + "<div class='snip'>138  int unitPriceCents = priceService.centsFor(line.getSku());\n"
          + "139  int quantity = line.getQuantity();      <span class='hot'>// entrée CSV, pas de max</span>\n"
          + "142  int totalCents = <span class='hot'>quantity * unitPriceCents;</span>   <span class='hot'>// int × int → registre 32 bits</span>\n"
          + "144  creditRepo.save(creditFor(line, <span class='hot'>totalCents</span>));  <span class='hot'>// écrit en base</span></div>"
          + "<p>Deux <b>int</b>, une multiplication, une écriture. Rien d'exotique — du code ordinaire, relu des milliers de fois par an.</p>"
          + "<div class='backlog'>🎫 <div><b>AL-1042 — « Integer overflow sur le montant de l'avoir »</b> dort dans votre backlog depuis <b>8 mois</b>. Le scanner avait raison. Personne n'a encore traduit l'alerte en risque — c'est exactement le travail de l'ambassadeur{{BACKLOG}}.</div></div>"
      }
    },
    {
      k: { en: "4:12:06 pm", fr: "16 h 12 min 06 s" },
      title: { en: "The register, live", fr: "Le registre, en direct" },
      mini: true,
      html: {
        en: "<p>Two ints, one product, a <b>32-bit register</b>. Follow <b>bit 31</b> — the one that decides the sign:</p>"
          + "<div class='bits mini' id='story-bits'></div>"
          + "<p id='story-bits-cap' style='margin-top:10px'></p>"
          + "<p class='hint' style='margin-top:16px'>💡 Curious about binary? The <a href='#m0-refresher' class='js-ref-open'>optional refresher</a> is right below.</p>",
        fr: "<p>Deux int, un produit, un <b>registre 32 bits</b>. Suivez le <b>bit 31</b> — celui qui décide du signe :</p>"
          + "<div class='bits mini' id='story-bits'></div>"
          + "<p id='story-bits-cap' style='margin-top:10px'></p>"
          + "<p class='hint' style='margin-top:16px'>💡 Curieux du binaire ? Le <a href='#m0-refresher' class='js-ref-open'>rappel optionnel</a> est juste en dessous.</p>"
      }
    },
    {
      k: { en: "4:12:09 pm", fr: "16 h 12 min 09 s" },
      title: { en: "The write to the database", fr: "L'écriture en base" },
      html: {
        en: "<div class='invoice'><div class='t'>Credit note #4471 — written to the DB</div>"
          + "<div class='amt'>−€21 449 675.11</div>"
          + "<div class='sub'>expected: +€21 499 997.85 · the gap is exactly 2^32 cents</div></div>"
          + "<p><b>A refund computed wrongly</b>, a full month of bookkeeping in doubt, <b>PCI-DSS</b> scope. Nobody “hacked” anything: the amount was <b>computed wrong</b> — the register truncated, the sign bit flipped.</p>"
          + "<p><b>You just lived a CWE-190{{LIVED}}.</b> Next: the machine, under your fingers.</p>"
          + "<a class='cta' href='#m4'>→ Go to the exercises</a> "
          + "<a class='cta ghost2' style='border:1px solid var(--acc-line);background:transparent;color:var(--acc-ink)' href='#m1'>Inspect the register up close</a>",
        fr: "<div class='invoice'><div class='t'>Avoir n° 4471 — écrit en base</div>"
          + "<div class='amt'>−21 449 675,11 €</div>"
          + "<div class='sub'>attendu : +21 499 997,85 € · l'écart vaut exactement 2^32 centimes</div></div>"
          + "<p><b>Un remboursement mal calculé</b>, un mois de comptabilité en doute, périmètre <b>PCI-DSS</b>. Personne n'a « hacké » : le montant a été <b>mal calculé</b> — le registre a tronqué, le bit de signe a basculé.</p>"
          + "<p><b>Vous venez de vivre une CWE-190{{LIVED}}.</b> Maintenant : la machine, sous vos doigts.</p>"
          + "<a class='cta' href='#m4'>→ Aller aux exercices</a> "
          + "<a class='cta ghost2' style='border:1px solid var(--acc-line);background:transparent;color:var(--acc-ink)' href='#m1'>Inspecter le registre de près</a>"
      }
    }
  ];

  /* =================================================================
     Act 0 — M3 : proof from the wild
     ================================================================= */
  const CVES = [
    {
      tag: "CVE-2021-3711",
      title: {
        en: "OpenSSL — the overflow that shortens the key",
        fr: "OpenSSL — l'overflow qui raccourcit la clé"
      },
      body: {
        en: [
          "<b>What overflows?</b> In <code>EVP_CipherUpdate</code>, the size computation of the decryption buffer (<code>inl + block</code>) overflows on SM2 curves: the allocated buffer comes out too short.",
          "<b>Why it's worse than a crash.</b> Decryption silently truncates — a “decrypted” SM2 pair can yield a <b>short session key</b>: the search space drops from ~2^384 to ~2^25, <b>brute-forceable in minutes</b>. No crash, no traces.",
          "<b>In your backlog.</b> OpenSSL 1.1.1k sits in your base images (AL-2101/2102): the fix is a Platform image rebuild, not your application code."
        ],
        fr: [
          "<b>Qu'est-ce qui déborde ?</b> Dans <code>EVP_CipherUpdate</code>, le calcul de taille du buffer de déchiffrement (<code>inl + block</code>) déborde sur les courbes SM2 : le buffer alloué est trop court.",
          "<b>Pourquoi c'est pire qu'un crash.</b> Le déchiffrement tronque en silence — une paire SM2 « déchiffrée » peut produire une <b>clé de session courte</b> : l'espace de recherche passe de ~2^384 à ~2^25, <b>brutable en minutes</b>. Pas de crash, pas de traces.",
          "<b>Dans votre backlog.</b> OpenSSL 1.1.1k est dans vos images de base (AL-2101/2102) : le correctif est une reconstruction d'image Plateforme, pas du code applicatif."
        ]
      }
    },
    {
      tag: "CVE-2023-4863",
      title: {
        en: "libwebp — from wrap to out-of-bounds heap write, exploited at scale",
        fr: "libwebp — du dépassement à l'écriture hors bloc exploitée à grande échelle"
      },
      body: {
        en: [
          "<b>What overflows?</b> The lossless decoder computes a buffer size from attacker-controlled data (a plain WebP file), without a strict bound → <b>heap overflow</b> (CWE-190 → CWE-787).",
          "<b>Why every ambassador must know it.</b> Actively exploited at scale in 2023, by simply uploading a hostile file. No authentication, no targeted crash.",
          "<b>In your backlog.</b> libwebp 1.2.1 is in pdf-service (AL-2107), which processes client uploads — <b>the</b> P1 of the next fix sprint."
        ],
        fr: [
          "<b>Qu'est-ce qui déborde ?</b> Le décodeur lossless calcule une taille de buffer à partir de données contrôlées par l'attaquant (un simple fichier WebP), sans borne stricte → <b>overflow du heap</b> (CWE-190 → CWE-787).",
          "<b>Pourquoi tout ambassadeur doit le connaître.</b> Exploité activement et à grande échelle en 2023, rien qu'en téléversant un fichier hostile. Pas d'authentification, pas de crash ciblé.",
          "<b>Dans votre backlog.</b> libwebp 1.2.1 est dans pdf-service (AL-2107), qui traite les envois clients — <b>le</b> P1 du prochain sprint de correction."
        ]
      }
    },
    {
      tag: { en: "Scanner", fr: "Scanner" },
      title: {
        en: "What the scanner sees… and what it doesn't",
        fr: "Ce que le scanner voit… et ce qu'il ne voit pas"
      },
      body: {
        en: [
          "<b>The scanner follows the dataflow</b>: source → computation → sink, and flags arithmetic on inputs not trivially bounded.",
          "<b>It usually doesn't propagate:</b> canonical guards (<code>if (b && a > SIZE_MAX / b)</code>), masks (<code>&amp; 0x7FFFFFFF</code>), bounds set upstream (DTO validation <code>@Max(200)</code>, <code>bodyParser raw({limit:'1mb'})</code>), or dead code (0 remaining imports).",
          "<b>Consequence.</b> Most CWE-190 findings in a healthy queue are those 4 families of false positives: you are the one documenting the constraint the machine can't see."
        ],
        fr: [
          "<b>Le scanner suit le flux de données</b> : source → calcul → sortie, et signale l'arithmétique sur des entrées non trivialement bornées.",
          "<b>Il ne propage en général pas :</b> les gardes canoniques (<code>if (b && a > SIZE_MAX / b)</code>), les masques (<code>&amp; 0x7FFFFFFF</code>), les bornes posées en amont (validation DTO <code>@Max(200)</code>, <code>bodyParser raw({limit:'1mb'})</code>), ou le code mort (0 import restant).",
          "<b>Conséquence.</b> L'essentiel des findings CWE-190 d'une queue saine appartiennent à ces 4 familles de faux positifs : c'est vous qui documentez la contrainte que la machine ne voit pas."
        ]
      }
    }
  ];

  /* =================================================================
     Act 0 — M4 : exercises (statements public, answers in answers.json)
     ================================================================= */
  const EX_META = [
    {
      id: "D1", ctrl: "pair",
      title: { en: "Exercise 1 — The negative invoice", fr: "Exercice 1 — La facture négative" },
      text: {
        en: "Find a <b>(quantity, price in cents)</b> pair whose mathematical product is <b>positive</b>, but which stores <b>negative</b> in the int32 register.",
        fr: "Trouvez un couple <b>(quantité, prix en centimes)</b> dont le produit mathématique est <b>positif</b>, mais qui se stocke <b>négatif</b> dans le registre int32."
      },
      hint: {
        en: "Aim for a product between 2^31 = 2 147 483 648 and 2^32 = 4 294 967 295. Module 1 (type “int 32”) is your assistant.",
        fr: "Visez un produit entre 2^31 = 2 147 483 648 et 2^32 = 4 294 967 295. Le module 1 (type « int 32 ») est votre assistant."
      },
      a: { label: { en: "quantity", fr: "quantité" }, min: 1, max: 2000, def: 120 },
      b: { label: { en: "price (cents)", fr: "prix (centimes)" }, min: 100, max: 9999999, def: 8000000 }
    },
    {
      id: "D2", ctrl: "pair",
      title: { en: "Exercise 2 — The ghost allocation", fr: "Exercice 2 — L'allocation fantôme" },
      text: {
        en: "Find <b>(nmemb, itemsize)</b>, both non-zero, whose product <b>wraps back to 0</b> in uint32: malloc(0) receives a near-empty block that the loop will fill at the real volume.",
        fr: "Trouvez <b>(nmemb, itemsize)</b>, tous deux non nuls, dont le produit <b>retombe sur 0</b> en uint32 : malloc(0) reçoit un bloc quasi vide que la remplira au volume réel."
      },
      hint: {
        en: "65 536 = 2^16. Multiplied by itself: 2^16 × 2^16 = <b>2^32</b> — but the register only has bits 0…31: <b>bit 32 does not exist</b>, everything collapses to 0. Type exact values in the numeric fields.",
        fr: "65 536 = 2^16. Multiplié par lui-même : 2^16 × 2^16 = <b>2^32</b> — mais le registre n'a que les bits 0…31 : <b>le bit 32 n'existe pas</b>, tout s'effondre sur 0. Saisissez les valeurs exactes dans les champs numériques."
      },
      a: { label: "nmemb", min: 100, max: 200000, def: 1200 },
      b: { label: "itemsize", min: 100, max: 200000, def: 42000 }
    },
    {
      id: "D3", ctrl: "num",
      title: { en: "Exercise 3 — The missing guard", fr: "Exercice 3 — La garde manquante" },
      text: {
        en: "quantity is capped at <b>100 000</b> by CSV validation. What is the <b>maximum</b> unitPriceCents value (signed int32) without overflow?",
        fr: "quantity est plafonnée à <b>100 000</b> par la validation CSV. Quelle est la valeur <b>maximale</b> de unitPriceCents (int32 signé) sans overflow ?"
      },
      hint: {
        en: "(2^31 − 1) / 100 000 — round down.",
        fr: "(2^31 − 1) / 100 000 — arrondi inférieur."
      }
    },
    {
      id: "D4", ctrl: "mcq",
      title: { en: "Exercise 4 — The legitimate wrap", fr: "Exercice 4 — Le dépassement légitime" },
      text: {
        en: "In which case is wraparound the <b>intended</b> behaviour, to close as FP with an intent comment?",
        fr: "Dans quel cas le dépassement est-il le comportement <b>voulu</b>, à clore en FP avec un commentaire d'intention ?"
      },
      hint: {
        en: "A ring buffer is a fixed-size array: head moves by modulo, and a <b>counter just counts</b> — it never addresses memory.",
        fr: "Un ring buffer est un tableau de taille fixe : head avance par modulo, et un <b>compteur compte</b> — il n'adresse jamais la mémoire."
      },
      options: [
        { id: "neg-invoice", label: { en: "An invoice amount in int32 that flips negative", fr: "Un montant de facture en int32 qui devient négatif" } },
        { id: "ring", label: { en: "A uint16 ring-buffer counter that wraps at 65 535 and indexes nothing", fr: "Un compteur uint16 de ring buffer qui boucle à 65 535 et n'indexe rien" } },
        { id: "file-offset", label: { en: "A file offset in uint32 that jumps to 0 past 4 GB", fr: "Un offset de fichier en uint32 qui repart à 0 au-delà de 4 Go" } }
      ],
      optionWhy: {
        "neg-invoice": {
          en: "Here the wraparound corrupts a <b>money amount</b>: this is AL-1042, a P1 — not a false positive.",
          fr: "Ici le dépassement corrompt un <b>montant d'argent</b> : c'est AL-1042, un P1 — pas un faux positif."
        },
        "file-offset": {
          en: "A jumping file offset silently rewrites the beginning of the export: real corruption (the AL-1063 family), never intentional.",
          fr: "Un offset qui saute réécrit silencieusement le début de l'export : vraie corruption (famille AL-1063), jamais intentionnel."
        }
      }
    },
    {
      id: "D5", ctrl: "mcq",
      title: { en: "Exercise 5 — The overflow that kills crypto", fr: "Exercice 5 — L'overflow qui tue la crypto" },
      text: {
        en: "<b>📘 Context.</b> In OpenSSL's SM2 decryption (CVE-2021-3711), the buffer-size computation overflows: the heap grants a <b>too-short buffer</b> during the decryption. Why is this far worse than a simple crash?",
        fr: "<b>📘 Contexte.</b> Dans le déchiffrement SM2 d'OpenSSL (CVE-2021-3711), le calcul de taille du buffer déborde : le heap accorde un <b>buffer trop court</b> pendant le déchiffrement. Pourquoi est-ce bien pire qu'un simple crash ?"
      },
      hint: {
        en: "The overflow doesn't break the service: it breaks a property of the decrypted output.",
        fr: "L'overflow ne casse pas le service : il casse une propriété de la sortie déchiffrée."
      },
      options: [
        { id: "log-leak", label: { en: "It leaks keys in plaintext into the logs", fr: "Il fuit les clés en clair dans les logs" } },
        { id: "short-key", label: { en: "The too-short buffer during decryption yields a shorter session key → the search space collapses (easy brute force)", fr: "Le buffer trop court pendant le déchiffrement produit une clé de session plus courte → l'espace de recherche s'effondre (force brute facile)" } },
        { id: "etc-shadow", label: { en: "It allows writing into /etc/shadow", fr: "Il permet d'écrire dans /etc/shadow" } }
      ],
      optionWhy: {
        "log-leak": {
          en: "No key is logged: the output is <b>truncated</b>, not leaked. That is exactly what makes it invisible.",
          fr: "Aucune clé n'est loguée : la sortie est <b>tronquée</b>, pas fuite. C'est justement ce qui la rend invisible."
        },
        "etc-shadow": {
          en: "A heap overflow in a library gives no such privilege: the victim is the data inside the process.",
          fr: "Un overflow de heap en bibliothèque ne donne pas un tel privilège : la victime est la donnée dans le processus."
        }
      }
    }
  ];

  /* =================================================================
     Act 0 — guided micro-steps (blocking comprehension questions)
     answer = option id. Completion of the step action is detected by
     act0.js (live state or button) — see GATE in act0.js.
     ================================================================= */
  const GUIDED = {
    m1: [
      {
        id: "bits",
        title: { en: "A value is a pattern of bits", fr: "Une valeur est un motif de bits" },
        instr: {
          en: "Drag the <b>quantity</b> slider and watch the register: every value is stored as a pattern of 32 boxes — 1 or 0. Nothing is broken yet.",
          fr: "Faites glisser la <b>quantité</b> et regardez le registre : toute valeur se stocke en 32 cases — 1 ou 0. Rien n'est cassé pour l'instant."
        },
        question: {
          q: { en: "How many bits does an int32 register hold?", fr: "Combien de bits contient un registre int32 ?" },
          options: [
            { id: "b8", label: { en: "8 bits", fr: "8 bits" } },
            { id: "b16", label: { en: "16 bits", fr: "16 bits" } },
            { id: "b32", label: { en: "32 bits", fr: "32 bits" } }
          ],
          answer: "b32"
        }
      },
      {
        id: "sign",
        title: { en: "Bit 31 is the sign bit", fr: "Le bit 31 est le bit de signe" },
        instr: {
          en: "Now push the product past <b>2 147 483 647</b> (quantity × price) and watch the leftmost bit: when it lights up <b>red</b>, the reading of the value collapses.",
          fr: "Poussez maintenant le produit au-delà de <b>2 147 483 647</b> (quantité × prix) et regardez le bit de gauche : quand il s'allume en <b>rouge</b>, la lecture de la valeur s'effondre."
        },
        question: {
          q: { en: "When bit 31 is lit, int32 reads the stored value as…", fr: "Quand le bit 31 est allumé, int32 lit la valeur stockée comme…" },
          options: [
            { id: "neg", label: { en: "a negative number", fr: "un nombre négatif" } },
            { id: "double", label: { en: "twice the real value", fr: "le double de la vraie valeur" } },
            { id: "zero", label: { en: "zero", fr: "zéro" } }
          ],
          answer: "neg"
        }
      },
      {
        id: "trunc",
        title: { en: "Truncation: only the low 32 bits survive", fr: "Troncature : seuls les 32 bits de poids faible survivent" },
        instr: {
          en: "Go further: pass <b>4 294 967 295</b> (2^32). The <b>« ? »</b> boxes on the left are the bits the register throws away — the exact product is computed, then <b>sliced</b>.",
          fr: "Allez plus loin : passez <b>4 294 967 295</b> (2^32). Les cases « ? » de gauche sont les bits que le registre jette — le produit exact est calculé, puis <b>tranché</b>."
        },
        question: {
          q: { en: "What does the register keep from the exact product?", fr: "Que garde le registre du produit exact ?" },
          options: [
            { id: "all", label: { en: "everything, in two registers", fr: "tout, dans deux registres" } },
            { id: "low32", label: { en: "only the 32 lowest bits (product mod 2^32)", fr: "seuls les 32 bits de poids faible (produit mod 2^32)" } },
            { id: "rounded", label: { en: "the value rounded to the nearest unit", fr: "la valeur arrondie à l'unité" } }
          ],
          answer: "low32"
        }
      },
      {
        id: "invoice",
        title: { en: "The corrupted invoice", fr: "La facture corrompue" },
        instr: {
          en: "Replay the incident values (215 × 9 999 999) with the button below — and watch the invoice at the bottom right.",
          fr: "Rejouez les valeurs de l'incident (215 × 9 999 999) avec le bouton ci-dessous — et regardez la facture en bas à droite."
        },
        action: { id: "replay", label: { en: "▶ Replay the incident values", fr: "▶ Rejouer les valeurs de l'incident" } },
        question: {
          q: { en: "Why is the credit note negative?", fr: "Pourquoi l'avoir est-il négatif ?" },
          options: [
            { id: "wrap-sign", label: { en: "the register truncated the product and the sign bit flipped", fr: "le registre a tronqué le produit et le bit de signe a basculé" } },
            { id: "minus", label: { en: "a minus sign slipped into the CSV", fr: "un signe moins s'est glissé dans le CSV" } },
            { id: "db", label: { en: "the database refused the row", fr: "la base a refusé la ligne" } }
          ],
          answer: "wrap-sign"
        }
      }
    ],
    m2: [
      {
        id: "block",
        title: { en: "malloc() hands out a block", fr: "malloc() distribue un bloc" },
        instr: {
          en: "Click <code>malloc(4000)</code>: the heap hands out a memory block of the requested size. That's all malloc does — it's the <b>warehouse of memory</b>.",
          fr: "Cliquez sur <code>malloc(4000)</code> : le heap accorde un bloc mémoire de la taille demandée. C'est tout ce que fait malloc — c'est l'<b>entrepôt de la mémoire</b>."
        },
        question: {
          q: { en: "malloc(4000) hands out…", fr: "malloc(4000) accorde…" },
          options: [
            { id: "block4000", label: { en: "a 4000-byte memory block", fr: "un bloc mémoire de 4000 octets" } },
            { id: "rows", label: { en: "4000 memory blocks", fr: "4000 blocs mémoire" } },
            { id: "nothing", label: { en: "nothing — it only computes a size", fr: "rien — elle calcule seulement une taille" } }
          ],
          answer: "block4000"
        }
      },
      {
        id: "product",
        title: { en: "The argument is a product", fr: "L'argument est un produit" },
        instr: {
          en: "In real code the size is computed first: <code>malloc(nmemb × itemsize)</code>. Move <b>nmemb</b> (rows) and <b>itemsize</b> (bytes per row) — the exact product is displayed below.",
          fr: "En vrai code, la taille est calculée avant : <code>malloc(nmemb × itemsize)</code>. Déplacez <b>nmemb</b> (lignes) et <b>itemsize</b> (octets par ligne) — le produit exact s'affiche ci-dessous."
        },
        question: {
          q: { en: "12 rows × 8 bytes per row: what size is requested?", fr: "12 lignes × 8 octets par ligne : quelle taille est demandée ?" },
          options: [
            { id: "s20", label: { en: "20 bytes", fr: "20 octets" } },
            { id: "s96", label: { en: "96 bytes", fr: "96 octets" } },
            { id: "s108", label: { en: "108 bytes", fr: "108 octets" } }
          ],
          answer: "s96"
        }
      },
      {
        id: "trunc",
        title: { en: "The register truncates what malloc hears", fr: "Le registre tronque ce que malloc entend" },
        instr: {
          en: "The size computation runs in a <b>32-bit register</b>. Press <b>▶ The malloc(0) ghost</b> (65 536 × 65 536): the exact product needs 33 bits, the register keeps… 0. Compare the two counters.",
          fr: "Le calcul de taille passe par un <b>registre 32 bits</b>. Appuyez sur <b>▶ Le fantôme malloc(0)</b> (65 536 × 65 536) : le produit exact exige 33 bits, le registre garde… 0. Comparez les deux compteurs."
        },
        question: {
          q: { en: "Past 2^32 bytes, what size does malloc receive?", fr: "Au-delà de 2^32 octets, quelle taille malloc reçoit-il ?" },
          options: [
            { id: "exact", label: { en: "the exact product, on 64 bits", fr: "le produit exact, sur 64 bits" } },
            { id: "trunc", label: { en: "the product truncated to 32 bits", fr: "le produit tronqué sur 32 bits" } },
            { id: "always0", label: { en: "always 0", fr: "toujours 0" } }
          ],
          answer: "trunc"
        }
      },
      {
        id: "loop",
        title: { en: "The loop writes at real volume", fr: "La boucle écrit au volume réel" },
        instr: {
          en: "The loop that fills the block runs <b>nmemb times</b> — it knows nothing about the truncation. Press <b>⏭ one iteration</b> and follow the code line: at some point the writes pass the green edge.",
          fr: "La boucle qui remplit le bloc tourne <b>nmemb fois</b> — elle ignore tout de la troncature. Appuyez sur <b>⏭ une itération</b> et suivez la ligne de code : à un moment les écritures franchissent la limite verte."
        },
        question: {
          q: { en: "The first write past the edge…", fr: "La première écriture au-delà de la limite…" },
          options: [
            { id: "refused", label: { en: "is refused by the CPU", fr: "est refusée par le CPU" } },
            { id: "oob", label: { en: "overwrites memory right after the block", fr: "écrase la mémoire juste après le bloc" } },
            { id: "restart", label: { en: "restarts at the beginning of the block", fr: "repart au début du bloc" } }
          ],
          answer: "oob"
        }
      },
      {
        id: "victim",
        title: { en: "What's beyond belongs to someone", fr: "Ce qui est au-delà appartient à quelqu'un" },
        instr: {
          en: "The heap is a shared warehouse: <b>right after your block starts someone else's data</b>. Run the loop to the end and watch the neighbour block — here, session keys.",
          fr: "Le heap est un entrepôt partagé : <b>juste après votre bloc commence la donnée de quelqu'un d'autre</b>. Lancez la boucle jusqu'au bout et regardez le bloc voisin — ici, des clés de session."
        },
        question: {
          q: { en: "Who owns the memory just after the block?", fr: "Qui possède la mémoire juste après le bloc ?" },
          options: [
            { id: "nobody", label: { en: "nobody — it is free space", fr: "personne — c'est de l'espace libre" } },
            { id: "neigh", label: { en: "another allocation (someone else's data)", fr: "une autre allocation (la donnée de quelqu'un d'autre)" } },
            { id: "cpu", label: { en: "the CPU registers", fr: "les registres du CPU" } }
          ],
          answer: "neigh"
        }
      },
      {
        id: "guard",
        title: { en: "The guard: refuse before allocating", fr: "La garde : refuser avant d'allouer" },
        instr: {
          en: "There is one line that closes the hole — <b>before</b> the allocation. Enable the guard below and replay the same values: malloc returns <b>NULL</b>, the neighbour survives. Hover each term of the guard.",
          fr: "Il existe une ligne qui ferme la faille — <b>avant</b> l'allocation. Activez la garde ci-dessous et rejouez les mêmes valeurs : malloc renvoie <b>NULL</b>, le voisin survit. Survolez chaque terme de la garde."
        },
        question: {
          q: { en: "When must the guard run?", fr: "Quand la garde doit-elle tourner ?" },
          options: [
            { id: "after", label: { en: "after malloc, on the result", fr: "après malloc, sur le résultat" } },
            { id: "before", label: { en: "before malloc, on the size computation", fr: "avant malloc, sur le calcul de taille" } },
            { id: "never", label: { en: "it is useless — the CPU blocks overflows", fr: "elle est inutile — le CPU bloque les overflows" } }
          ],
          answer: "before"
        }
      }
    ]
  };

  /* =================================================================
     Act 1 — the 12 alert cards (content only: no verdict, no risk).
     cost = dev-hours a fix would consume (drives the 12 h budget).
     ================================================================= */
  const ALERTS = [
    {
      id: "AL-1042", kind: "SAST", sev: "High", epss: null, cost: 1,
      service: "payments-core", where: "CreditNoteBatcher.java:142",
      snippet: "141  int quantity = line.getQuantity();        // CSV, no max\n142  int totalCents = quantity * unitPriceCents;\n144  creditRepo.save(creditFor(line, totalCents));",
      context: {
        en: "The credit-note path from Friday's incident. Internet-facing batch endpoint, client CSV, amounts written to the ledger. The fix is one line (long + cap).",
        fr: "Le chemin des avoirs de l'incident du vendredi. Endpoint de batch exposé, CSV client, montants écrits au grand livre. Le correctif tient en une ligne (long + plafond)."
      }
    },
    {
      id: "AL-1049", kind: "SAST", sev: "Medium", epss: null, cost: 2,
      service: "cache-shard", where: "SlabIndexer.java:31",
      snippet: "29  int hash = key.hashCode();\n31  int idx = (hash & 0x7FFFFFFF) % SLAB_SIZE;   // SLAB_SIZE = 2^31\n32  return slab[idx];",
      context: {
        en: "Internal cache, no money involved. The mask bounds the index to [0 ; 2^31−1] and the slab holds exactly 2^31 entries. Scanner flags the multiplication at line 30.",
        fr: "Cache interne, aucun argent en jeu. Le masque borne l'index dans [0 ; 2^31−1] et la dalle contient exactement 2^31 entrées. Le scanner signale la multiplication ligne 30."
      }
    },
    {
      id: "AL-1055", kind: "SAST", sev: "Medium", epss: null, cost: 2,
      service: "report-export", where: "exporter.c:45",
      snippet: "43  if (rows && rows > SIZE_MAX / sizeof(row_t))\n44      return -1;                  // canonical guard\n45  row_t *table = malloc(rows * sizeof(row_t));",
      context: {
        en: "Nightly PDF export. Lines 43-45 hold the canonical guard, checked before the allocation — the scanner does not propagate it to line 45.",
        fr: "Export PDF nocturne. Les lignes 43-45 portent la garde canonique, vérifiée avant l'allocation — le scanner ne la propage pas jusqu'à la ligne 45."
      }
    },
    {
      id: "AL-1063", kind: "SAST", sev: "High", epss: null, cost: 2,
      service: "ledger-dump", where: "dump.c:28",
      snippet: "27  uint32_t offset = 0;\n28  offset += chunk_len;          // wraps past 4 GB\n29  write_at(fd, offset, chunk);  // writes back at 0",
      context: {
        en: "Internal nightly service that dumps the ledger to flat files. Runs are now above 4 GB: the offset wraps and rewrites the head of the file. Financial data, not exposed to the Internet.",
        fr: "Service interne nocturne qui vide le grand livre dans des fichiers plats. Les runs dépassent 4 Go : l'offset boucle et réécrit l'en-tête du fichier. Données financières, non exposées à Internet."
      }
    },
    {
      id: "AL-1077", kind: "SAST", sev: "Medium", epss: null, cost: 1,
      service: "legacy-crm", where: "legacy_parser.rb",
      snippet: "— file deleted in v2.9 (2024-11-08) —\n— project archived in the scanner on 2024-12-02, still alerts —",
      context: {
        en: "The finding points to a file that no longer exists: deleted in v2.9, the project is archived. The alert keeps firing every night.",
        fr: "Le finding pointe un fichier qui n'existe plus : supprimé en v2.9, le projet est archivé. L'alerte se déclenche chaque nuit."
      }
    },
    {
      id: "AL-1082", kind: "SAST", sev: "Critical", epss: null, cost: 3,
      service: "media-upload", where: "upng.js:118 (vendored)",
      snippet: "117  var nmemb = hdr.frames, itemsize = hdr.stride;\n118  var buf = malloc(nmemb * itemsize);   // client-controlled header\n119  for (i = 0; i < nmemb; i++) write_row(buf, i);",
      context: {
        en: "Internet-facing upload endpoint parsing PNG headers with a vendored library, unmaintained since 2019. nmemb and itemsize come from the file. A public PoC exists; the library has 0 remaining imports elsewhere (it is the only user).",
        fr: "Endpoint de téléversement exposé qui parse l'en-tête PNG avec une bibliothèque vendorisée, plus maintenue depuis 2019. nmemb et itemsize viennent du fichier. Un PoC public existe ; la bibliothèque n'a plus aucun autre import (cet unique usage)."
      }
    },
    {
      id: "AL-2101", kind: "SCA", sev: "High", epss: "0,1 %", cost: 1,
      service: "base image platform-12", where: "openssl 1.1.1k",
      snippet: "FROM registry.internal/platform:12   # openssl 1.1.1k\nCVE-2021-3711 · SM2 decryption buffer overflow\nused by: auth-gateway, billing-core",
      context: {
        en: "The Platform base image ships OpenSSL 1.1.1k (CVE-2021-3711). Two services inherit it. Fixing means rebuilding the base image — one action protects both.",
        fr: "L'image de base Plateforme embarque OpenSSL 1.1.1k (CVE-2021-3711). Deux services l'héritent. Corriger = reconstruire l'image de base — une action protège les deux."
      }
    },
    {
      id: "AL-2102", kind: "SCA", sev: "High", epss: "0,1 %", cost: 0,
      service: "billing-core", where: "openssl 1.1.1k",
      snippet: "FROM registry.internal/platform:12   # openssl 1.1.1k\nCVE-2021-3711 · same advisory as AL-2101",
      context: {
        en: "Same CVE, same base image, another scanner project: billing-core simply inherits platform-12. Same root cause as AL-2101.",
        fr: "Même CVE, même image de base, un autre projet scanner : billing-core hérite simplement de platform-12. Même cause racine que AL-2101."
      }
    },
    {
      id: "AL-2107", kind: "SCA", sev: "High", epss: "97 %", cost: 3,
      service: "pdf-service", where: "libwebp 1.2.1",
      snippet: "libwebp 1.2.1   CVE-2023-4863   EPSS 97 %\npdf-service: converts client uploads (WebP) to PDF",
      context: {
        en: "libwebp 1.2.1 in pdf-service, which converts client uploads — the CVE-2023-4863 pattern you played in Act 0, exploited in the wild at scale. EPSS 97 %.",
        fr: "libwebp 1.2.1 dans pdf-service, qui convertit les envois clients — le motif CVE-2023-4863 joué dans l'Acte 0, exploité dans la nature à grande échelle. EPSS 97 %."
      }
    },
    {
      id: "AL-2113", kind: "SCA", sev: "Medium", epss: "1,1 %", cost: 2,
      service: "partner-bridge", where: "jackson-databind 2.9.10",
      snippet: "partner-bridge  ·  jackson-databind 2.9.10\nservice retirement: 31/03 · owner: platform-core (named)\ncompensating control: network ACL + no deserialization of untrusted input\nreview: quarterly",
      context: {
        en: "Deprecated serializer in partner-bridge, a service announced for retirement on 31/03 by its named owner platform-core. Strict network ACLs, no untrusted deserialization, quarterly review already scheduled. Bumping means rewriting the mapping layer (2 dev-days and a regression risk).",
        fr: "Sérialiseur déprécié dans partner-bridge, service annoncé en retrait le 31/03 par son responsable nommé platform-core. ACL réseau strictes, aucune désérialisation de données non fiables, revue trimestrielle déjà planifiée. Monter de version = réécrire la couche de mapping (2 j/homme et un risque de régression)."
      }
    },
    {
      id: "AL-2118", kind: "SCA", sev: "Medium", epss: "2,0 %", cost: 1,
      service: "batch-scheduler", where: "log4j-core 2.14",
      snippet: "batch-scheduler · log4j-core 2.14\nanalysis: vulnerable path unreachable (0 call site)\nfix available: bump to 2.17 — one line, no API change",
      context: {
        en: "log4j-core 2.14 in batch-scheduler: the vulnerable code path is unreachable (0 call site, confirmed by the AppSec analysis), but the bump to 2.17 is a one-line change with no API impact.",
        fr: "log4j-core 2.14 dans batch-scheduler : le chemin de code vulnérable est inatteignable (0 site d'appel, confirmé par l'analyse AppSec), mais la montée en 2.17 est un changement d'une ligne sans impact d'API."
      }
    },
    {
      id: "AL-2122", kind: "SCA", sev: "Low", epss: null, cost: 1,
      service: "media-upload", where: "netty 3.x",
      snippet: "media-upload · netty 3.x\nimports remaining: 0 (grep -r 'org.jboss.netty')\nvulnerable path removed in v3 (migration to netty 4)",
      context: {
        en: "netty 3.x still declared in the dependencies of media-upload, but 0 remaining imports: the vulnerable path was removed in v3 during the migration to netty 4.",
        fr: "netty 3.x toujours déclaré dans les dépendances de media-upload, mais 0 import restant : le chemin vulnérable a été retiré en v3 lors de la migration vers netty 4."
      }
    }
  ];

  /* =================================================================
     Étape 0 — the data path (5 stations). Figures are SCHEMAS: one
     drawing + one sentence each — the whole step runs on < 300 words.
     Numbers (checked): 215 × 9 999 999 = 2 149 999 785 → stored
     −2 144 967 511 · 65 536 × 65 536 = 2^32 → malloc receives 0.
     ================================================================= */
  const STATIONS = [
    {
      id: "csv", num: 1,
      name: { en: "The CSV", fr: "Le CSV" },
      tag: { en: "the data enters", fr: "la donnée entre" },
      line: { en: "A row like any other.", fr: "Une ligne comme les autres." },
      fig: {
        en: "<div class='figtag'>credit-notes.csv · Friday 4:12 pm</div>"
          + "<table class='csvt'><tr><th>Client</th><th>quantity</th><th>unitPriceCents</th></tr>"
          + "<tr><td>ACME-11</td><td>84</td><td>2 450 000</td></tr>"
          + "<tr><td>DELTA-7</td><td>12</td><td>1 500 000</td></tr>"
          + "<tr><td>NORTE-3</td><td class='hotrow'>215</td><td class='hotrow'>9 999 999</td></tr></table>",
        fr: "<div class='figtag'>credit-notes.csv · vendredi 16 h 12</div>"
          + "<table class='csvt'><tr><th>Client</th><th>quantité</th><th>prixUnitCent</th></tr>"
          + "<tr><td>ACME-11</td><td>84</td><td>2 450 000</td></tr>"
          + "<tr><td>DELTA-7</td><td>12</td><td>1 500 000</td></tr>"
          + "<tr><td>NORTE-3</td><td class='hotrow'>215</td><td class='hotrow'>9 999 999</td></tr></table>"
      }
    },
    {
      id: "calc", num: 2,
      name: { en: "The calculation", fr: "Le calcul" },
      tag: { en: "the exact product", fr: "le produit exact" },
      line: { en: "The CPU computes the exact product.", fr: "Le CPU calcule le produit exact." },
      fig: {
        en: "<div class='figtag'>CreditNoteBatcher.java · line 142</div>"
          + "<div class='snip'>int totalCents = quantity * unitPriceCents;</div>"
          + "<div class='figrow'><span class='figlbl'>215 × 9 999 999</span><b class='figbig'>2 149 999 785</b><span class='figok'>exact</span></div>",
        fr: "<div class='figtag'>CreditNoteBatcher.java · ligne 142</div>"
          + "<div class='snip'>int totalCents = quantity * unitPriceCents;</div>"
          + "<div class='figrow'><span class='figlbl'>215 × 9 999 999</span><b class='figbig'>2 149 999 785</b><span class='figok'>exact</span></div>"
      }
    },
    {
      id: "reg", num: 3,
      name: { en: "The register", fr: "Le registre" },
      tag: { en: "32 bits", fr: "32 bits" },
      line: { en: "32 bits: what fits stays, the rest is thrown away.", fr: "32 bits : ce qui tient reste, le reste est jeté." },
      fig: {
        en: "<div class='figtag'>int32 — the register</div>"
          + "<div class='bits' id='dp-bits'></div>"
          + "<div class='figrow figkey'><span class='k31'>bit 31 = the sign</span><span class='figlbl'>kept ↑ · thrown away ↓ (mod 2³²)</span></div>"
          + "<div class='figtag spark-t'>stored amount vs quantity — the wrap sawtooth</div>"
          + "<div class='sparkwrap'><svg class='spark' id='dp-spark'></svg></div>"
          + "<div class='blvl'><span>205</span><span class='sp-drop'>215 → it drops</span><span>230</span></div>",
        fr: "<div class='figtag'>int32 — le registre</div>"
          + "<div class='bits' id='dp-bits'></div>"
          + "<div class='figrow figkey'><span class='k31'>bit 31 = le signe</span><span class='figlbl'>tenu ↑ · jeté ↓ (mod 2³²)</span></div>"
          + "<div class='figtag spark-t'>montant stocké selon la quantité — la dent de scie</div>"
          + "<div class='sparkwrap'><svg class='spark' id='dp-spark'></svg></div>"
          + "<div class='blvl'><span>205</span><span class='sp-drop'>215 → ça chute</span><span>230</span></div>"
      },
      /* bits + sawtooth are computed, not typed */
      after: (panel, st) => {
        drawBits($("dp-bits"));
        const ys = [];
        for (let q = 205; q <= 230; q++) ys.push(Number(M.wrapI32(BigInt(q) * 9999999n) / 100n));
        st.sparkline($("dp-spark"), ys, {});
      }
    },
    {
      id: "block", num: 4,
      name: { en: "The block", fr: "Le bloc" },
      tag: { en: "malloc", fr: "malloc" },
      line: { en: "malloc grants what the truncated register says.", fr: "malloc accorde ce que dit le registre tronqué." },
      fig: {
        en: "<div class='figtag'>upload.c · the allocation</div>"
          + "<div class='figrow'><span class='figlbl'>asked</span><b>4 294 967 296 O</b><span class='figlbl'>granted</span><b class='figbad'>0 O</b></div>"
          + "<div class='dblock'><span>the block</span></div>"
          + "<p class='fignote'>→ the loop writes <b>65 536</b> rows anyway (nmemb)</p>",
        fr: "<div class='figtag'>upload.c · l'allocation</div>"
          + "<div class='figrow'><span class='figlbl'>demandé</span><b>4 294 967 296 O</b><span class='figlbl'>accordé</span><b class='figbad'>0 O</b></div>"
          + "<div class='dblock'><span>le bloc</span></div>"
          + "<p class='fignote'>→ la boucle écrit <b>65 536</b> lignes quand même (nmemb)</p>"
      }
    },
    {
      id: "neigh", num: 5,
      name: { en: "The neighbour", fr: "Le voisin" },
      tag: { en: "someone else's data", fr: "la donnée d'autrui" },
      line: { en: "Right after the block: someone else's data.", fr: "Juste après le bloc : la donnée de quelqu'un d'autre." },
      fig: {
        en: "<div class='figtag'>heap — right after our block</div>"
          + "<div class='dneigh'><span>bloc voisin · session keys</span><b id='dp-vic'>intact</b></div>"
          + "<div class='hgrid' id='dp-vicgrid'></div>"
          + "<p class='fignote'>nothing crashes — the corruption is <b>silent</b>.</p>",
        fr: "<div class='figtag'>heap — juste après notre bloc</div>"
          + "<div class='dneigh'><span>bloc voisin · clés de session</span><b id='dp-vic'>intact</b></div>"
          + "<div class='hgrid' id='dp-vicgrid'></div>"
          + "<p class='fignote'>aucun crash — la corruption est <b>silencieuse</b>.</p>"
      },
      after: () => {
        const g = $("dp-vicgrid"); if (!g) return;
        let h = "";
        for (let k = 0; k < 32; k++) h += "<span class='vcell clean'></span>";
        g.innerHTML = h;
      }
    }
  ];

  /* every station: its figure + ONE sentence underneath (+ optional hook) */
  function drawBits(host) {
    if (!host) return;
    const u = 2149999785n;              // the incident product (fits 32 bits, bit 31 lit)
    let h = "<div class='bit ghost' title='thrown away'>?</div><span class='gap'>←</span>";
    for (let i = 31; i >= 0; i--) {
      const on = ((u >> BigInt(i)) & 1n) === 1n;
      h += "<div class='bit" + (on ? (i === 31 ? " sign" : "") + " on" : "") + "'>" + (on ? "1" : "0") + "</div>";
      if (i === 16) h += "<span class='gap'>·</span>";
    }
    host.innerHTML = h;
  }
  STATIONS.forEach(s => {
    s.build = (panel, st) => {
      panel.innerHTML = "<div class='fig fig-" + s.id + "'>" + pick(s.fig) + "</div><p class='figline'>" + pick(s.line) + "</p>";
      if (s.after) s.after(panel, st);
    };
  });

  /* =================================================================
     Étape 0 v5 — LAB 01 « La ligne de trop »
     One bug, one chain, one object: the buffer and its wall.
     Numbers verified with public/math.js (test/lab.test.js):
       42 949 × 100 000 = 4 294 900 000   (< 2^32: fits)
       42 950 × 100 000 = 4 295 000 000   (2^32 + 32 704)
       → uint32 keeps 32 704; one row = 100 000 > 32 704
       → overflow per row = 67 296; gap wanted/allocated = 2^32
     ================================================================= */
  const LAB = {
    kicker: { en: "LAB 01 · CWE-190", fr: "LAB 01 · CWE-190" },
    title: { en: "One row too many", fr: "La ligne de trop" },
    lead: { en: "One calculation. One buffer. One neighbour.", fr: "Un calcul. Un buffer. Un voisin." },
    stepsAria: { en: "Lab steps", fr: "Étapes du lab" },
    steps: [
      { n: 1, name: { en: "The count", fr: "Le compte" } },
      { n: 2, name: { en: "The wall", fr: "Le mur" } },
      { n: 3, name: { en: "The chain", fr: "La chaîne" } }
    ],

    scenario: {
      count: 42950,
      rowSize: 100000,
      exact: 4295000000,
      capacity: 4294967296,
      wrapped: 32704,
      overflowPerRow: 67296,
      maxRows: 42949,
      gap: 4294967296
    },

    mem: {
      title: { en: "MEMORY · TO SCALE", fr: "MÉMOIRE · VUE À L'ÉCHELLE" },
      scale: { en: "scale: 1 row = 100 000 bytes", fr: "échelle : 1 ligne = 100 000 octets" },
      buffer: { en: "ALLOCATED BUFFER", fr: "BUFFER ALLOUÉ" },
      neighbour: { en: "NEIGHBOUR · SESSION KEYS", fr: "VOISIN · CLÉS DE SESSION" },
      intact: { en: "intact", fr: "intact" },
      corrupt: { en: "corrupted", fr: "corrompu" },
      overwriting: { en: "overwriting…", fr: "écrasement…" },
      rows: { en: "rows", fr: "lignes" },
      bytes: { en: "bytes", fr: "octets" },
      unknown: "?"
    },

    count: {
      kicker: { en: "01 · THE COUNT", fr: "01 · LE COMPTE" },
      title: { en: "What does malloc receive?", fr: "Que reçoit malloc ?" },
      lead: { en: "42 950 rows × 100 000 bytes. The exact total is 4 295 000 000. The register has 32 bits.",
              fr: "42 950 lignes × 100 000 octets. Le total exact fait 4 295 000 000. Le registre a 32 bits." },
      exact: { en: "exact total", fr: "total exact" },
      capacity: { en: "32-bit capacity", fr: "capacité 32 bits" },
      outside: { en: "outside the register", fr: "hors registre" },
      threshold: { en: "42 949 rows fit · 42 950 is one too many", fr: "42 949 lignes tiennent · 42 950, une de trop" },
      hint: { en: "A 32-bit register holds 4 294 967 296 values (0 → 4 294 967 295). The exact total goes past.",
              fr: "Un registre 32 bits contient 4 294 967 296 valeurs (0 → 4 294 967 295). Le total exact dépasse." },
      wrong: { en: "Not yet. 4 295 000 000 is the exact product, but it exceeds 4 294 967 296. The register only keeps what fits in 32 bits.",
               fr: "Pas encore. 4 295 000 000 est le produit exact, mais il dépasse 4 294 967 296. Le registre ne garde que ce qui tient dans 32 bits." },
      right: { en: "Exactly. 4 295 000 000 − 4 294 967 296 = 32 704. That is the number malloc receives.",
               fr: "Exact. 4 295 000 000 − 4 294 967 296 = 32 704. C'est le nombre que malloc reçoit." },
      cta: { en: "Continue →", fr: "Continuer →" },
      bufferHint: { en: "The buffer size appears once you answer.", fr: "La taille du buffer apparaîtra quand tu auras répondu." },
      bufferReady: { en: "The buffer holds 32 704 bytes. One row is 100 000: it does not fit.",
                     fr: "Le buffer contient 32 704 o. Une ligne en fait 100 000 : elle ne rentre pas." },
      options: [
        { v: "exact", value: 4295000000, label: { en: "the exact product", fr: "le produit exact" } },
        { v: "wrapped", value: 32704, label: { en: "the truncated result", fr: "le résultat tronqué" } },
        { v: "zero", value: 0, label: { en: "zero", fr: "zéro" } }
      ]
    },

    wall: {
      kicker: { en: "02 · THE WALL", fr: "02 · LE MUR" },
      title: { en: "Put the row in the buffer", fr: "Pose la ligne dans le buffer" },
      lead: { en: "Drag the 100 000-byte row into the buffer — or click to write it.",
              fr: "Glisse la ligne de 100 000 octets dans le buffer — ou clique pour l'écrire." },
      rowLabel: { en: "ROW 1 · 100 000 bytes", fr: "LIGNE 1 · 100 000 octets" },
      dragHint: { en: "drag into the buffer", fr: "glisse dans le buffer" },
      drop: { en: "drop here", fr: "dépose ici" },
      writeBtn: { en: "Write row 1", fr: "Écrire la ligne 1" },
      writing: { en: "Writing…", fr: "Écriture…" },
      writingSub: { en: "32 704 bytes allocated · 100 000 to write", fr: "32 704 o alloués · 100 000 o à écrire" },
      after: { en: "The row does not fit: 67 296 bytes land in the neighbour.",
               fr: "La ligne ne rentre pas : 67 296 octets atterrissent chez le voisin." },
      why: { en: "The buffer does not know its size. memcpy writes at the address it is given. There is no wall.",
             fr: "Le buffer ne connaît pas sa taille. memcpy écrit à l'adresse qu'on lui donne. Il n'y a pas de mur." },
      cta: { en: "See the chain →", fr: "Voir la chaîne →" },
      replayWrite: { en: "↻ replay the write", fr: "↻ rejouer l'écriture" },
      stageHint: { en: "Drag the row into the buffer zone — or use the button on the left.",
                   fr: "Glisse la ligne dans la zone du buffer — ou utilise le bouton à gauche." },
      statsBuffer: { en: "32 704 bytes in the buffer", fr: "32 704 o dans le buffer" },
      statsNeigh: { en: "67 296 bytes in the neighbour", fr: "67 296 o chez le voisin" },
      varsBuffer: { en: "buffer", fr: "buffer" },
      varsRow: { en: "row", fr: "ligne" },
      dropAria: { en: "Allocated buffer zone: drop the row here", fr: "Zone du buffer alloué : dépose la ligne ici" }
    },

    chain: {
      kicker: { en: "03 · THE CHAIN", fr: "03 · LA CHAÎNE" },
      title: { en: "Which number stops the loop?", fr: "Quel nombre arrête la boucle ?" },
      lead: { en: "The buffer is small. The loop keeps going.", fr: "Le buffer est petit. La boucle, elle, continue." },
      wanted: { en: "wanted", fr: "voulu" },
      allocated: { en: "allocated", fr: "alloué" },
      written: { en: "written", fr: "écrit" },
      rows: { en: "rows", fr: "lignes" },
      gap: { en: "gap", fr: "écart" },
      gapValue: { en: "exactly 2³² bytes", fr: "exactement 2³² octets" },
      codeTitle: { en: "THE CODE", fr: "LE CODE" },
      takeawayTitle: { en: "REMEMBER", fr: "À RETENIR" },
      takeaway: { en: "The calculation was done in 32 bits. malloc received the truncated result. The loop wrote the planned number. Between the two, there is no wall.",
                  fr: "Le calcul a été fait en 32 bits. malloc a reçu le résultat tronqué. La boucle a écrit le nombre prévu. Entre les deux, il n'y a pas de mur." },
      options: [
        { v: "alloc", label: { en: "32 704 — the allocated size", fr: "32 704 — la taille allouée" } },
        { v: "rows", label: { en: "42 950 — the number of rows", fr: "42 950 — le nombre de lignes" } }
      ],
      wrong: { en: "No. 32 704 is the buffer size. The loop iterates on count, the number of rows: 42 950.",
               fr: "Non. 32 704 est la taille du buffer. La boucle itère sur count, le nombre de lignes : 42 950." },
      right: { en: "Exactly. The loop never reads the allocated size. It writes 42 950 rows — the number that was planned.",
               fr: "Exact. La boucle ne lit jamais la taille allouée. Elle écrit 42 950 lignes — le nombre prévu." },
      replay: { en: "↻ Replay the lab", fr: "↻ Rejouer le lab" },
      done: { en: "3/3 · lab complete", fr: "3/3 · lab terminé" },
      nextLab: { en: "The guard? That is Lab 02.", fr: "La garde ? C'est le Lab 02." }
    },

    code: [
      "<span class='ck'>uint32_t</span> total = count * row_size; <i>// 32 704</i>",
      "<span class='ck'>char</span> *buf = malloc(total); <i>// 32 704</i>",
      "<span class='ck'>for</span> (uint32_t i = 0; i &lt; count; i++) <i>// 42 950</i>",
      "    memcpy(buf + i * row_size, row, row_size); <i>// 100 000</i>"
    ]
  };

  root.SPRINT_CONTENT = { STORY, CVES, EX_META, GUIDED, ALERTS, STATIONS, LAB };
  if (typeof module !== "undefined" && module.exports) module.exports = root.SPRINT_CONTENT;
})(typeof self !== "undefined" ? self : this);
