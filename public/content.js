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
          "<b>In your backlog.</b> libwebp 1.2.1 is in pdf-service, which processes client uploads — <b>the</b> P1 of the next fix sprint."
        ],
        fr: [
          "<b>Qu'est-ce qui déborde ?</b> Le décodeur lossless calcule une taille de buffer à partir de données contrôlées par l'attaquant (un simple fichier WebP), sans borne stricte → <b>overflow du heap</b> (CWE-190 → CWE-787).",
          "<b>Pourquoi tout ambassadeur doit le connaître.</b> Exploité activement et à grande échelle en 2023, rien qu'en téléversant un fichier hostile. Pas d'authentification, pas de crash ciblé.",
          "<b>Dans votre backlog.</b> libwebp 1.2.1 est dans pdf-service, qui traite les envois clients — <b>le</b> P1 du prochain sprint de correction."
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
  /* =================================================================
     Act 1 — the Monday queue: FIVE inbound alerts, Snyk-style.
     Each card carries its INPUTS (severity, CVSS, EPSS+percentile,
     data flow, code, impact, business context) — but NOT its priority
     score: the risk lives ONLY in answers.json and is revealed at the
     debrief. Ranking is a judgment call, never a sort.
     Platform order (facilitator answers.json) = risk descending:
       AL-1082 918 · AL-1042 715 · AL-2101 640 · AL-1063 420 · AL-1055 55
     ================================================================= */
  const ALERTS = [
    {
      id: "AL-1082", kind: "SAST", source: "SNYK CODE", sev: "Critical",
      cwe: "CWE-190", cvss: "9.8", epss: "61 %", epssPct: 0.998,
      service: "media-upload", where: "upng.js:118 (vendored)",
      title: {
        en: "{{mem}} in upng.js",
        fr: "{{mem}} dans upng.js"
      },
      summary: {
        en: "Unsanitized input from <i class='fsrc'>the PNG header</i> flows into <i class='fsink'>malloc</i>, where it sizes the buffer. This may result in {{memcons}}.",
        fr: "Une donnée non contrôlée, venue de <i class='fsrc'>l'en-tête PNG</i>, est transmise à <i class='fsink'>malloc</i> pour dimensionner le tampon. Résultat possible : {{memcons}}."
      },
      flowLabel: "data", flowSteps: 4, flowFiles: 1,
      flow: [
        { file: "upng.js", line: "117:29", text: "hdr.frames, hdr.stride", tag: "SOURCE", step: "1-2" },
        { file: "upng.js", line: "118:23", text: "nmemb * itemsize", step: "3" },
        { file: "upng.js", line: "118:15", text: "malloc(nmemb * itemsize)", tag: "SINK", step: "4" }
      ],
      codeFirst: 117, codeHot: 118,
      variants: {
        c: { file: "vendored/upng.c", code: [
          "uint32_t nmemb = hdr.frames, itemsize = hdr.stride;",
          "uint8_t *buf = malloc(nmemb * itemsize);  // client-controlled header",
          "for (uint32_t i = 0; i < nmemb; i++) write_row(buf, i);"
        ] },
        java: { file: "vendored/Upng.java", code: [
          "int nmemb = hdr.frames, itemsize = hdr.stride;",
          "byte[] buf = new byte[nmemb * itemsize];  // client-controlled header",
          "for (int i = 0; i < nmemb; i++) writeRow(buf, i);"
        ] },
        cs: { file: "vendored/Upng.cs", code: [
          "int nmemb = hdr.frames, itemsize = hdr.stride;",
          "byte[] buf = new byte[nmemb * itemsize];  // client-controlled header",
          "for (int i = 0; i < nmemb; i++) WriteRow(buf, i);"
        ] }
      },
      fix: {
        en: "Guard before {{alloc}} (the Lab 1 check): if (nmemb > SIZE_MAX / itemsize) return NULL.",
        fr: "Garde avant {{alloc}} (celle du Lab 1) : si (nmemb > SIZE_MAX / itemsize) return NULL."
      },
      impact: {
        en: "{{memcons}} — from a crafted PNG on the public upload endpoint.",
        fr: "{{memcons}} — depuis une image PNG forgée sur le service de téléversement public."
      },
      context: {
        en: "Internet-facing upload endpoint parsing PNG headers with a vendored library, unmaintained since 2019. nmemb and itemsize come from the file. A public PoC exists; the library has 0 remaining imports elsewhere (it is the only user).",
        fr: "Service de téléversement exposé qui décode l'en-tête PNG avec une bibliothèque vendorisée, plus maintenue depuis 2019. nmemb et itemsize viennent du fichier. Un PoC public existe ; la bibliothèque n'est nulle part ailleurs (c'est son unique usage)."
      }
    },
    {
      id: "AL-1042", kind: "SAST", source: "SNYK CODE", sev: "High",
      cwe: "CWE-190", cvss: "7.5", epss: "8 %", epssPct: 0.97,
      service: "payments-core", where: "CreditNoteBatcher.java:142",
      title: {
        en: "Integer Overflow in CreditNoteBatcher.java",
        fr: "Dépassement d'entier dans CreditNoteBatcher.java"
      },
      summary: {
        en: "Unsanitized input from <i class='fsrc'>the client CSV</i> flows into <i class='fsink'>an int multiplication</i>, where it wraps past 2³¹. The ledger then stores a negative credit.",
        fr: "Une donnée non contrôlée, venue du <i class='fsrc'>CSV client</i>, arrive dans <i class='fsink'>une multiplication en int</i> qui dépasse 2³¹ et repasse en négatif. Le grand livre enregistre alors un avoir négatif."
      },
      flowLabel: "data", flowSteps: 3, flowFiles: 1,
      flow: [
        { file: "CreditNoteBatcher.java", line: "141:24", text: "line.getQuantity() ← credit-notes.csv", tag: "SOURCE", step: "1" },
        { file: "CreditNoteBatcher.java", line: "142:26", text: "quantity * unitPriceCents", step: "2" },
        { file: "CreditNoteBatcher.java", line: "143:5", text: "ledger.add(creditFor(line, totalCents))", tag: "SINK", step: "3" }
      ],
      codeFirst: 141, codeHot: 142,
      variants: {
        c: { file: "payments-core/credit_note_batcher.c", code: [
          "int quantity = line_get_quantity(line);   // CSV, client-controlled",
          "int total_cents = quantity * unit_price_cents;",
          "ledger_add(credit_for(line, total_cents));"
        ] },
        java: { file: "payments-core/CreditNoteBatcher.java", code: [
          "int quantity = line.getQuantity();   // CSV, client-controlled",
          "int totalCents = quantity * unitPriceCents;",
          "ledger.add(creditFor(line, totalCents));"
        ] },
        cs: { file: "payments-core/CreditNoteBatcher.cs", code: [
          "int quantity = line.Quantity;       // CSV, client-controlled",
          "int totalCents = quantity * unitPriceCents;",
          "ledger.Add(CreditFor(line, totalCents));"
        ] }
      },
      fix: {
        en: "One line: compute in 64-bit and cap the quantity (the Lab 2 pattern).",
        fr: "Une seule ligne : calculer en 64 bits et plafonner la quantité (le motif du Lab 2)."
      },
      impact: {
        en: "Ledger corruption at scale: negative credits, refund fraud, falsified accounting extracts.",
        fr: "Le grand livre enregistre des avoirs négatifs : perte d'argent directe, fraudes au remboursement, extraits comptables faux."
      },
      context: {
        en: "The credit-note path from Friday's incident. Internet-facing batch endpoint, client CSV, amounts written to the ledger. Runs at scale every night.",
        fr: "Le circuit des avoirs — celui de l'incident de vendredi. Traitement exposé, CSV client, montants écrits tels quels dans le grand livre. Exécuté chaque nuit, à grande échelle."
      }
    },
    {
      id: "AL-2101", kind: "SCA", source: "SNYK OPEN SOURCE", sev: "High",
      cwe: "CWE-190", cvss: "8.1", epss: "0,1 %", epssPct: 0.55,
      service: "base image platform-12", where: "openssl 1.1.1k",
      title: {
        en: "Heap-based Buffer Overflow in openssl",
        fr: "Débordement de tampon (heap) dans openssl"
      },
      summary: {
        en: "The base image ships <i class='fsrc'>openssl 1.1.1k</i>, whose <i class='fsink'>SM2 decryption</i> wraps its buffer-size calculation before the copy. Both services inherit it: the compromise is remote, from any SM2 payload.",
        fr: "L'image de base embarque <i class='fsrc'>openssl 1.1.1k</i> : pendant le <i class='fsink'>déchiffrement SM2</i>, le calcul de taille du tampon déborde avant la copie. Les deux services l'héritent — l'attaque est distante, depuis n'importe quelle charge SM2."
      },
      flowLabel: "through", flowSteps: 3, flowFiles: 2,
      flow: [
        { file: "platform-12", line: "base image", text: "registry.internal/platform:12", step: "1" },
        { file: "openssl", line: "1.1.1k", text: "CVE-2021-3711 · SM2 decryption", step: "2" },
        { file: "sm2_crypt.c", line: "decrypt", text: "sm2_decrypt(buf_len)", tag: "SINK", step: "3" }
      ],
      codeFile: "platform-12/Dockerfile", codeFirst: 1, codeHot: 1,
      code: [
        "FROM registry.internal/platform:12   # openssl 1.1.1k",
        "# CVE-2021-3711 · SM2 decryption: buffer-size wrap",
        "# upstream fix: the missing bound check — 1.1.1l",
        "# inherited by: auth-gateway, billing-core"
      ],
      fix: {
        en: "Upgrade openssl to 1.1.1l — one rebuild of platform-12 patches both services.",
        fr: "Mettre openssl à jour en 1.1.1l : un rebuild de platform-12 corrige les deux services."
      },
      impact: {
        en: "Heap corruption while decrypting SM2 payloads → code execution on auth-gateway AND billing-core.",
        fr: "Corruption du tas pendant le déchiffrement SM2 → exécution de code sur auth-gateway ET billing-core."
      },
      context: {
        en: "EPSS is tiny, but it sits in the base image: one rebuild protects both services. The upstream fix adds the missing bound check — the same guard family as the Lab.",
        fr: "EPSS minuscule, mais la faille est dans l'image de base : un seul rebuild protège les deux services. Le correctif upstream ajoute la garde qui manquait — la même famille que celle du Lab."
      }
    },
    {
      id: "AL-1063", kind: "SAST", source: "SNYK CODE", sev: "High",
      cwe: "CWE-190", cvss: "7.1", epss: "4 %", epssPct: 0.93,
      service: "ledger-dump", where: "dump.c:28",
      title: {
        en: "Integer Overflow in dump.c",
        fr: "Dépassement d'entier dans dump.c"
      },
      summary: {
        en: "<i class='fsrc'>chunk_len</i> accumulates into a <i class='fsink'>32-bit offset</i>, which wraps past 4 GB — the write lands back at the head of the file.",
        fr: "<i class='fsrc'>chunk_len</i> s'ajoute à un <i class='fsink'>offset 32 bits</i> qui déborde après 4 Go et repart à zéro : l'écriture retombe au début du fichier."
      },
      flowLabel: "data", flowSteps: 3, flowFiles: 1,
      flow: [
        { file: "dump.c", line: "28:13", text: "chunk_len (run size > 4 GB)", tag: "SOURCE", step: "1" },
        { file: "dump.c", line: "28:3", text: "offset += chunk_len", step: "2" },
        { file: "dump.c", line: "29:3", text: "write_at(fd, offset, chunk)", tag: "SINK", step: "3" }
      ],
      codeFirst: 27, codeHot: 28,
      variants: {
        c: { file: "ledger-dump/dump.c", code: [
          "uint32_t offset = 0;",
          "offset += chunk_len;          // wraps past 4 GB",
          "write_at(fd, offset, chunk);  // writes back at 0"
        ] },
        java: { file: "ledger-dump/Dump.java", code: [
          "int offset = 0;",
          "offset += chunkLen;           // wraps past 4 GB",
          "writeAt(fd, offset, chunk);   // writes back at 0"
        ] },
        cs: { file: "ledger-dump/Dump.cs", code: [
          "uint offset = 0;",
          "offset += chunkLen;           // wraps past 4 GB",
          "WriteAt(fd, offset, chunk);   // writes back at 0"
        ] }
      },
      fix: {
        en: "Make the offset 64-bit and check the run size before the write.",
        fr: "Passer l'offset en 64 bits et vérifier la taille du traitement avant l'écriture."
      },
      impact: {
        en: "The 4 GB dump rewrites its own header: ledger data loss, corrupted extracts.",
        fr: "L'export de 4 Go réécrit son propre en-tête : données du grand livre perdues, extraits comptables corrompus."
      },
      context: {
        en: "Internal nightly job that dumps the ledger to flat files. Runs now exceed 4 GB. Financial data — but internal only, not Internet-exposed.",
        fr: "Tâche interne nocturne qui exporte le grand livre vers des fichiers plats. Les traitements dépassent désormais 4 Go. Données financières — mais en interne, non exposé à Internet."
      }
    },
    {
      id: "AL-1055", kind: "SAST", source: "SNYK CODE", sev: "High",
      cwe: "CWE-190", cvss: "7.0", epss: "1 %", epssPct: 0.82,
      service: "report-export", where: "exporter.c:45",
      title: {
        en: "Integer Overflow in exporter.c",
        fr: "Dépassement d'entier dans exporter.c"
      },
      summary: {
        en: "Unsanitized input from <i class='fsrc'>the row count</i> flows into <i class='fsink'>malloc</i>, where it sizes the buffer. This may result in {{memcons}}.",
        fr: "Une donnée non contrôlée, venue du <i class='fsrc'>nombre de lignes</i>, est transmise à <i class='fsink'>malloc</i> pour dimensionner le tampon. Résultat possible : {{memcons}}."
      },
      flowLabel: "data", flowSteps: 2, flowFiles: 1,
      flow: [
        { file: "exporter.c", line: "43:13", text: "rows (config)", tag: "SOURCE", step: "1" },
        { file: "exporter.c", line: "45:21", text: "malloc(rows * sizeof(row_t))", tag: "SINK", step: "2" }
      ],
      codeFirst: 43, codeHot: 45,
      variants: {
        c: { file: "report-export/exporter.c", code: [
          "if (rows && rows > SIZE_MAX / sizeof(row_t))",
          "    return -1;                 // canonical guard, BEFORE malloc",
          "row_t *table = malloc(rows * sizeof(row_t));"
        ] },
        java: { file: "report-export/Exporter.java", code: [
          "if (rows != 0 && rows > Integer.MAX_VALUE / ROW_SIZE)",
          "    return -1;                 // canonical guard, BEFORE the allocation",
          "byte[] table = new byte[rows * ROW_SIZE];"
        ] },
        cs: { file: "report-export/Exporter.cs", code: [
          "if (rows != 0 && rows > int.MaxValue / ROW_SIZE)",
          "    return -1;                 // canonical guard, BEFORE the allocation",
          "byte[] table = new byte[rows * ROW_SIZE];"
        ] }
      },
      fix: {
        en: "The tool suggests: bound rows before malloc — if (rows > SIZE_MAX / sizeof(row_t)) return -1.",
        fr: "L'outil suggère : borner rows avant malloc — if (rows > SIZE_MAX / sizeof(row_t)) return -1."
      },
      impact: {
        en: "None. The guard aborts before malloc — nothing is ever written.",
        fr: "Aucun. La garde arrête tout avant malloc — rien n'est jamais écrit."
      },
      impactNone: true,
      context: {
        en: "Nightly PDF export. The scanner does not propagate the guard at line 43 to line 45, so the alert keeps firing. Read the code before you spend dev-hours.",
        fr: "Export PDF nocturne. Le scanner ne voit pas que la garde de la ligne 43 protège déjà la ligne 45 : l'alerte continue de se déclencher. Lis le code avant d'engager des h-dev."
      }
    },

  ];

  /* the one sentence the act must leave in the room (debrief) */
  const TRIAGE = {
    takeaway: {
      en: "Severity does not set the order — risk does: EPSS, exposure and leverage decide who goes first.",
      fr: "La criticité ne fait pas l'ordre — le risque décide : EPSS, exposition et effet de levier déterminent qui passe devant."
    }
  };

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
    kicker: { en: "STEP 0 · UNDERSTAND · CWE-190", fr: "ÉTAPE 0 · COMPRENDRE · CWE-190" },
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

    wrap: {
      kicker: { en: "01 · THE WRAP", fr: "01 · LE WRAP" },
      title: { en: "The counter that runs out of digits", fr: "Le compteur qui manque de chiffres" },
      lead: {
        en: "A counter has a fixed number of digits. Watch what happens to what does not fit.",
        fr: "Un compteur a un nombre fixe de chiffres. Regarde ce qui arrive à ce qui ne tient pas."
      },
      /* scene 1 — the odometer */
      odoK: { en: "A 4-DIGIT ODOMETER", fr: "UN ODOMÈTRE À 4 CHIFFRES" },
      odoBtn: { en: "+1", fr: "+1" },
      odoTodo: { en: "…9 998, 9 999, and then? Press +1.", fr: "…9 998, 9 999, et après ? Appuie sur +1." },
      odoRolled: {
        en: "You saw it: the 10 000th has no place — the extra 1 falls off. A 4-digit counter simply cannot show it.",
        fr: "Tu l'as vu : le 10 000e n'a pas de place — le 1 en trop tombe. Un compteur à 4 chiffres ne peut pas l'afficher."
      },
      /* scene 2 — the 32-bit register */
      regK: { en: "THE REGISTER — 32 BOXES", fr: "LE REGISTRE — 32 CASES" },
      regScale: { en: "1 box = 1 bit · bit 31 = the sign", fr: "1 case = 1 bit · bit 31 = le signe" },
      regRows: { en: "rows of 100 000 o", fr: "lignes de 100 000 o" },
      plus1: { en: "+1 row", fr: "+1 ligne" },
      fits: { en: "it still fits", fr: "ça tient encore" },
      seal: { en: "WRAPPED", fr: "DÉBORDE" },
      sealSub: { en: "bit 32 does not exist — it fell off", fr: "le bit 32 n'existe pas — il est tombé" },
      threshold: { en: "42 949 rows fit · 42 950 is one too many", fr: "42 949 lignes tiennent · 42 950, une de trop" },
      /* scene 3 — the proof */
      exactK: { en: "EXACT TOTAL", fr: "TOTAL EXACT" },
      keepK: { en: "WHAT THE REGISTER KEEPS", fr: "CE QUE LE REGISTRE GARDE" },
      gapK: { en: "the gap", fr: "l'écart" },
      gapValue: { en: "= 2^32, exactly", fr: "= 2^32, pile" },
      gapZero: { en: "= 0 — nothing is lost yet", fr: "= 0 — rien n'est encore perdu" },
      sawK: { en: "THE WRAP, SAWTOOTH — the stored value drops at every lap", fr: "LE WRAP, EN DENT DE SCIE — le stocké redescend à chaque tour" },
      /* the check */
      checkQ: {
        q: {
          en: "When the exact total passes 2^32, the gap between exact and stored is…",
          fr: "Quand le total exact dépasse 2^32, l'écart entre l'exact et le stocké vaut…"
        },
        options: [
          { id: "gap32", label: { en: "exactly 2^32", fr: "exactement 2^32" } },
          { id: "gap31", label: { en: "2^31", fr: "2^31" } },
          { id: "depends", label: { en: "it depends on the product", fr: "ça dépend du produit" } }
        ]
      },
      checkLocked: { en: "First make the register overflow — press +1 row past 42 950.", fr: "Fais d'abord déborder le registre — appuie sur +1 ligne au-delà de 42 950." },
      checkHint: { en: "Look at the two big counters — subtract them.", fr: "Regarde les deux grands compteurs — soustrais-les." },
      wrong: {
        en: "Not that. 2^31 is the sign threshold. The gap is the CAPACITY of the register: 2^32 = 4 294 967 296.",
        fr: "Pas ça. 2^31 est le seuil du signe. L'écart est la CAPACITÉ du registre : 2^32 = 4 294 967 296."
      },
      right: {
        en: "Exactly. The register keeps only 32 bits: what exceeds it is lost by whole laps of 2^32. The gap is always a multiple of 2^32.",
        fr: "Exact. Le registre ne garde que 32 bits : ce qui le dépasse se perd par tours entiers de 2^32. L'écart est toujours un multiple de 2^32."
      },
      cta: { en: "Continue →", fr: "Continuer →" }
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
      takeaway: { en: "The calculation was done in 32 bits. {{alloc}} received the truncated result. The loop wrote the planned number. Between the two, there is no wall.",
                  fr: "Le calcul a été fait en 32 bits. {{alloc}} a reçu le résultat tronqué. La boucle a écrit le nombre prévu. Entre les deux, il n'y a pas de mur." },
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

    codeVariants: {
      c: [
        "<span class='ck'>uint32_t</span> total = count * row_size; <i>// 32 704</i>",
        "<span class='ck'>char</span> *buf = malloc(total); <i>// 32 704</i>",
        "<span class='ck'>for</span> (uint32_t i = 0; i &lt; count; i++) <i>// 42 950</i>",
        "    memcpy(buf + i * row_size, row, row_size); <i>// 100 000</i>"
      ],
      java: [
        "<span class='ck'>int</span> total = count * row_size; <i>// 32 704</i>",
        "<span class='ck'>byte</span>[] buf = <span class='ck'>new</span> byte[total]; <i>// 32 704</i>",
        "<span class='ck'>for</span> (<span class='ck'>int</span> i = 0; i &lt; count; i++) <i>// 42 950</i>",
        "    writeRow(buf, i * row_size, row); <i>// 100 000</i>"
      ],
      cs: [
        "<span class='ck'>int</span> total = count * row_size; <i>// 32 704</i>",
        "<span class='ck'>byte</span>[] buf = <span class='ck'>new</span> byte[total]; <i>// 32 704</i>",
        "<span class='ck'>for</span> (<span class='ck'>int</span> i = 0; i &lt; count; i++) <i>// 42 950</i>",
        "    WriteRow(buf, i * row_size, row); <i>// 100 000</i>"
      ]
    }
  };

  /* =================================================================
     Act 2 — Snyk IGNORE REQUESTS. The participant IS the developer:
     from the Snyk issue, they qualify the alert (fp / tp) and write the
     one-line reason that goes into the ignore request — why it is a
     false positive, or why the risk is accepted (control, owner, expiry).
     4 false positives + 2 real-but-accepted. The verdict lives ONLY in
     answers.json: nothing here says fp or tp.
     ================================================================= */
  const IGNORES = [
    {
      id: "IGN-301", kind: "SAST", source: "SNYK CODE", sev: "High",
      cwe: "CWE-190", cvss: "7.5", epss: "1 %", epssPct: 0.76,
      service: "billing-catalog", where: "InvoiceLine.java:91",
      title: {
        en: "Integer Overflow in InvoiceLine.java",
        fr: "Dépassement d'entier dans InvoiceLine.java"
      },
      summary: {
        en: "Unsanitized input from <i class='fsrc'>the invoice line</i> flows into <i class='fsink'>an int multiplication</i> that computes the line total. This may wrap past 2³¹.",
        fr: "Une donnée non contrôlée, venue de <i class='fsrc'>la ligne de facture</i>, arrive dans <i class='fsink'>une multiplication en int</i> qui calcule le total de ligne. Elle peut dépasser 2³¹."
      },
      flowLabel: "data", flowSteps: 3, flowFiles: 1,
      flow: [
        { file: "InvoiceLine.java", line: "86:18", text: "line.getQuantity() ← billing payload", tag: "SOURCE", step: "1" },
        { file: "InvoiceLine.java", line: "91:22", text: "qty * price", step: "2" },
        { file: "InvoiceLine.java", line: "92:5", text: "invoice.add(line, total)", tag: "SINK", step: "3" }
      ],
      codeFirst: 86, codeHot: 91,
      variants: {
        c: { file: "billing-catalog/invoice_line.c", code: [
          "int qty = line_get_quantity(line);     // billing payload",
          "int price = line_get_unit_price(line);",
          "if (price != 0 && qty > INT_MAX / price) {",
          "    return ERR_LINE_TOO_LARGE;",
          "}",
          "int total = qty * price;",
          "invoice_add(line, total);"
        ] },
        java: { file: "billing-catalog/InvoiceLine.java", code: [
          "int qty = line.getQuantity();            // billing payload",
          "int price = line.getUnitPriceCents();",
          "if (price != 0 && qty > Integer.MAX_VALUE / price) {",
          "    throw new LineTooLargeException(qty, price);",
          "}",
          "int total = qty * price;",
          "invoice.add(line, total);"
        ] },
        cs: { file: "billing-catalog/InvoiceLine.cs", code: [
          "int qty = line.Quantity;              // billing payload",
          "int price = line.UnitPriceCents;",
          "if (price != 0 && qty > int.MaxValue / price) {",
          "    throw new LineTooLargeException(qty, price);",
          "}",
          "int total = qty * price;",
          "invoice.Add(line, total);"
        ] }
      },
      context: {
        en: "Subscription invoicing at month end. qty and price come from the billing payload. The alert has fired on every scan since the Java 17 migration.",
        fr: "Facturation des abonnements en fin de mois. qty et price viennent du payload de facturation. L'alerte se déclenche à chaque scan depuis la migration Java 17."
      }
    },
    {
      id: "IGN-302", kind: "SAST", source: "SNYK CODE", sev: "Medium",
      cwe: "CWE-190", cvss: "6.2", epss: "0,3 %", epssPct: 0.51,
      service: "stats-agg", where: "rollup.c:57",
      title: {
        en: "Integer Overflow in rollup.c",
        fr: "Dépassement d'entier dans rollup.c"
      },
      summary: {
        en: "Unsanitized input from <i class='fsrc'>the row counter</i> flows into <i class='fsink'>a 32-bit size computation</i> used to write the aggregate block. This may wrap past 4 GB.",
        fr: "Une donnée non contrôlée, venue du <i class='fsrc'>compteur de lignes</i>, arrive dans <i class='fsink'>un calcul de taille 32 bits</i> qui écrit le bloc agrégé. Il peut dépasser 4 Go."
      },
      flowLabel: "data", flowSteps: 3, flowFiles: 1,
      flow: [
        { file: "rollup.c", line: "55:22", text: "run->count, run->stride ← the warehouse run", tag: "SOURCE", step: "1" },
        { file: "rollup.c", line: "57:18", text: "rows * rowlen", step: "2" },
        { file: "rollup.c", line: "58:5", text: "write_block(fd, total, buf)", tag: "SINK", step: "3" }
      ],
      codeFirst: 55, codeHot: 57,
      variants: {
        c: { file: "stats-agg/rollup.c", code: [
          "uint32_t rows = run->count, rowlen = run->stride;",
          "",
          "uint32_t total = rows * rowlen;",
          "write_block(fd, total, buf);"
        ] },
        java: { file: "stats-agg/Rollup.java", code: [
          "int rows = run.count, rowlen = run.stride;",
          "",
          "int total = rows * rowlen;",
          "writeBlock(fd, total, buf);"
        ] },
        cs: { file: "stats-agg/Rollup.cs", code: [
          "uint rows = run.Count, rowlen = run.Stride;",
          "",
          "uint total = rows * rowlen;",
          "WriteBlock(fd, total, buf);"
        ] }
      },
      context: {
        en: "Nightly stats rollup over our own warehouse — no client input reaches this job. The biggest runs carry up to 1 000 000 rows x 8 000 bytes. Runs are monitored (abort pages), every output is checked by the checksum job, and the 64-bit refactor is ticketed for sprint 42 (owner: platform-core).",
        fr: "Rollup de stats nocturne sur notre propre entrepôt — aucune donnée client n'atteint ce job. Les plus gros traitements portent jusqu'à 1 000 000 lignes x 8 000 octets. Les runs sont supervisés (abort = pager), chaque sortie est contrôlée par le job de checksum, et la réécriture 64 bits est planifiée sprint 42 (responsable : platform-core)."
      }
    },
    {
      id: "IGN-303", kind: "SAST", source: "SNYK CODE", sev: "Medium",
      cwe: "CWE-190", cvss: "5.3", epss: "0,2 %", epssPct: 0.44,
      service: "render", where: "atlas.c:140",
      title: {
        en: "Integer Overflow in atlas.c",
        fr: "Dépassement d'entier dans atlas.c"
      },
      summary: {
        en: "Unsanitized input from <i class='fsrc'>the PNG dimensions</i> flows into <i class='fsink'>an int multiplication</i> that allocates the atlas. This may wrap past 2³¹.",
        fr: "Une donnée non contrôlée, venue des <i class='fsrc'>dimensions PNG</i>, arrive dans <i class='fsink'>une multiplication en int</i> qui alloue l'atlas. Elle peut dépasser 2³¹."
      },
      flowLabel: "data", flowSteps: 3, flowFiles: 1,
      flow: [
        { file: "atlas.c", line: "138:22", text: "hdr.width, hdr.height ← the PNG header", tag: "SOURCE", step: "1" },
        { file: "atlas.c", line: "140:17", text: "w * h", step: "2" },
        { file: "atlas.c", line: "141:15", text: "malloc(pixels * 4)", tag: "SINK", step: "3" }
      ],
      codeFirst: 138, codeHot: 140,
      variants: {
        c: { file: "render/atlas.c", code: [
          "unsigned w = hdr.width & 0x00000fffu;     // PNG header",
          "unsigned h = hdr.height & 0x00000fffu;",
          "int pixels = w * h;",
          "uint8_t *atlas = malloc(pixels * 4);"
        ] },
        java: { file: "render/Atlas.java", code: [
          "int w = hdr.width & 0x00000fff;          // PNG header",
          "int h = hdr.height & 0x00000fff;",
          "int pixels = w * h;",
          "byte[] atlas = new byte[pixels * 4];"
        ] },
        cs: { file: "render/Atlas.cs", code: [
          "uint w = hdr.width & 0x00000fffu;        // PNG header",
          "uint h = hdr.height & 0x00000fffu;",
          "int pixels = (int)(w * h);",
          "byte[] atlas = new byte[pixels * 4];"
        ] }
      },
      context: {
        en: "Texture-atlas builder for the catalogue thumbnails. The PNG header is client-controlled (sellers upload their own images), about 3 000 builds a day.",
        fr: "Constructeur d'atlas de textures pour les vignettes du catalogue. L'en-tête PNG est contrôlé par le client (les vendeurs téléversent leurs propres images), ~3 000 builds par jour."
      }
    },
    {
      id: "IGN-304", kind: "SAST", source: "SNYK CODE", sev: "High",
      cwe: "CWE-190", cvss: "7.1", epss: "0,8 %", epssPct: 0.71,
      service: "report-api", where: "RowBuffer.java:205",
      title: {
        en: "Integer Overflow in RowBuffer.java",
        fr: "Dépassement d'entier dans RowBuffer.java"
      },
      summary: {
        en: "Unsanitized input from <i class='fsrc'>the row count</i> flows into <i class='fsink'>an int multiplication</i> that sizes the report buffer. This may wrap past 2³¹.",
        fr: "Une donnée non contrôlée, venue du <i class='fsrc'>nombre de lignes</i>, arrive dans <i class='fsink'>une multiplication en int</i> qui dimensionne le buffer du rapport. Elle peut dépasser 2³¹."
      },
      flowLabel: "through", flowSteps: 3, flowFiles: 2,
      flow: [
        { file: "ReportQuery.java", line: "33:9", text: "SELECT … LIMIT 5000 — the fixed page query", tag: "SOURCE", step: "1" },
        { file: "RowBuffer.java", line: "205:20", text: "rows * ROW_SIZE", step: "2" },
        { file: "RowBuffer.java", line: "206:5", text: "new byte[bytes]", tag: "SINK", step: "3" }
      ],
      codeFirst: 203, codeHot: 205,
      variants: {
        c: { file: "report-api/row_buffer.c", code: [
          "int rows = query_row_count(query);    // report_query.c — LIMIT 5000",
          "const int ROW_SIZE = 4096;            // fixed record",
          "int bytes = rows * ROW_SIZE;",
          "uint8_t *buf = malloc(bytes);"
        ] },
        java: { file: "report-api/RowBuffer.java", code: [
          "int rows = query.rowCount();          // ReportQuery — LIMIT 5000",
          "final int ROW_SIZE = 4096;            // fixed record",
          "int bytes = rows * ROW_SIZE;",
          "byte[] buf = new byte[bytes];"
        ] },
        cs: { file: "report-api/RowBuffer.cs", code: [
          "int rows = query.RowCount();          // ReportQuery — LIMIT 5000",
          "const int ROW_SIZE = 4096;            // fixed record",
          "int bytes = rows * ROW_SIZE;",
          "byte[] buf = new byte[bytes];"
        ] }
      },
      context: {
        en: "Audit-report export over the last 5 000 rows: the query is fixed (SELECT … LIMIT 5000) and the record is 4 096 bytes by storage format. The report runs on demand from the back office.",
        fr: "Export du rapport d'audit sur les 5 000 dernières lignes : la requête est fixe (SELECT … LIMIT 5000) et l'enregistrement fait 4 096 octets par format de stockage. Le rapport tourne à la demande depuis le back office."
      }
    },
    {
      id: "IGN-305", kind: "SAST", source: "SNYK CODE", sev: "High",
      cwe: "CWE-190", cvss: "7.4", epss: "2 %", epssPct: 0.85,
      service: "admin-tools", where: "ReconcileJob.java:132",
      title: {
        en: "Integer Overflow in ReconcileJob.java",
        fr: "Dépassement d'entier dans ReconcileJob.java"
      },
      summary: {
        en: "Unsanitized input from <i class='fsrc'>the reconciliation CSV</i> flows into <i class='fsink'>an int multiplication</i> that totals each row. This may wrap past 2³¹ and store a negative total.",
        fr: "Une donnée non contrôlée, venue du <i class='fsrc'>CSV de rapprochement</i>, arrive dans <i class='fsink'>une multiplication en int</i> qui totalise chaque ligne. Elle peut dépasser 2³¹ et stocker un total négatif."
      },
      flowLabel: "data", flowSteps: 3, flowFiles: 1,
      flow: [
        { file: "ReconcileJob.java", line: "130:18", text: "row.getQuantity() ← reconciliation CSV", tag: "SOURCE", step: "1" },
        { file: "ReconcileJob.java", line: "132:22", text: "qty * priceCents", step: "2" },
        { file: "ReconcileJob.java", line: "133:5", text: "ledger.save(reconcile(row, total))", tag: "SINK", step: "3" }
      ],
      codeFirst: 130, codeHot: 132,
      variants: {
        c: { file: "admin-tools/reconcile_job.c", code: [
          "int qty = row_get_quantity(row);      // reconciliation CSV",
          "int price_cents = row_get_price(row);",
          "int total = qty * price_cents;",
          "ledger_save(reconcile(row, total));"
        ] },
        java: { file: "admin-tools/ReconcileJob.java", code: [
          "int qty = row.getQuantity();          // reconciliation CSV",
          "int priceCents = row.getPriceCents();",
          "int total = qty * priceCents;",
          "ledger.save(reconcile(row, total));"
        ] },
        cs: { file: "admin-tools/ReconcileJob.cs", code: [
          "int qty = row.Quantity;               // reconciliation CSV",
          "int priceCents = row.PriceCents;",
          "int total = qty * priceCents;",
          "ledger.Save(Reconcile(row, total));"
        ] }
      },
      context: {
        en: "Month-end reconciliation, run by two named operators from the admin console — no Internet exposure. Every total is reviewed line by line before posting, and the 64-bit rewrite is ticketed for sprint 42 (owner: platform-core). Biggest uploads: 250 000 lines, prices up to 9 000 cents.",
        fr: "Rapprochement de fin de mois, lancé par deux opérateurs nommés depuis la console d'admin — aucune exposition Internet. Chaque total est relu ligne à ligne avant comptabilisation, et la réécriture 64 bits est planifiée sprint 42 (responsable : platform-core). Plus gros imports : 250 000 lignes, prix jusqu'à 9 000 centimes."
      }
    },
    {
      id: "IGN-306", kind: "SAST", source: "SNYK CODE", sev: "High",
      cwe: "CWE-190", cvss: "8.0", epss: "3 %", epssPct: 0.9,
      service: "img-pipe", where: "frames.c:64",
      title: {
        en: "{{mem}} in frames.c",
        fr: "{{mem}} dans frames.c"
      },
      summary: {
        en: "Unsanitized input from <i class='fsrc'>the animation header</i> flows into <i class='fsink'>a size computation</i> passed to the allocator. This may result in {{memcons}}.",
        fr: "Une donnée non contrôlée, venue de <i class='fsrc'>l'en-tête d'animation</i>, arrive dans <i class='fsink'>un calcul de taille</i> transmis à l'allocation. Résultat possible : {{memcons}}."
      },
      flowLabel: "through", flowSteps: 3, flowFiles: 2,
      flow: [
        { file: "frames.c", line: "63:22", text: "hdr.frames, hdr.stride ← the animation header", tag: "SOURCE", step: "1" },
        { file: "frames.c", line: "64:15", text: "safe_alloc(nmemb, itemsize)", tag: "SINK", step: "2" },
        { file: "alloc.c", line: "31:5", text: "if (itemsize && nmemb > SIZE_MAX / itemsize) return NULL;", tag: "CHECK", step: "3" }
      ],
      codeFirst: 63, codeHot: 64,
      variants: {
        c: { file: "img-pipe/frames.c", code: [
          "uint32_t nmemb = hdr.frames, itemsize = hdr.stride;",
          "uint8_t *buf = safe_alloc(nmemb, itemsize);",
          "for (uint32_t i = 0; i < nmemb; i++) write_frame(buf, i);"
        ] },
        java: { file: "img-pipe/Frames.java", code: [
          "int nmemb = hdr.frames, itemsize = hdr.stride;",
          "byte[] buf = SafeAlloc.alloc(nmemb, itemsize);",
          "for (int i = 0; i < nmemb; i++) writeFrame(buf, i);"
        ] },
        cs: { file: "img-pipe/Frames.cs", code: [
          "uint nmemb = hdr.frames, itemsize = hdr.stride;",
          "byte[] buf = SafeAlloc.Alloc(nmemb, itemsize);",
          "for (uint i = 0; i < nmemb; i++) WriteFrame(buf, i);"
        ] }
      },
      context: {
        en: "Animated previews built from client-supplied GIF headers (internet-facing gallery). Every decoder allocates through the platform's shared helper, alloc.c.",
        fr: "Aperçus animés construits depuis des en-têtes GIF fournis par le client (galerie exposée). Chaque décodeur alloue via l'aide partagée de la plateforme, alloc.c."
      }
    }
  ];

  /* the one sentence Act 2 must leave in the room (debrief) */
  const IGNORE = {
    takeaway: {
      en: "An ignore request that holds = a proof (false positive) or a contract (accepted risk: control, owner, expiry).",
      fr: "Une demande d'ignore qui tient = une preuve (faux positif) ou un contrat (risque accepté : contrôle, responsable, expiration)."
    }
  };

  /* =================================================================
     Act 3 — LEAD DEV REVIEW. The participant is the lead dev: on each
     ignore request filed by a teammate, the code (several files, tabs)
     sits next to the dev's explicit request — and two buttons decide:
     ACCEPT the request, or REJECT it. Some requests hold (a real proof,
     a real acceptance contract), some must be refused (a fallacy:
     "we check {{alloc}}", "no one complained", "never happens in practice").
     The decision lives ONLY in answers.json: `claim` is what the dev
     says, never what the lead must answer.
     ================================================================= */
  const REVIEWS = [
    {
      id: "IR-401", claim: "fp",
      author: { name: "Nadia B.", team: "dev img-pipe" },
      request: {
        en: "False positive, and I can point at the proof: the alert flags frames.c:64, but the allocation goes through safe_alloc() — not the raw one. The canonical guard lives in alloc.c:31 and refuses every wrapping pair (nmemb > SIZE_MAX / itemsize) BEFORE allocating. I replayed the header fuzzing from last quarter: no wrap ever reaches the copy. Ignore request, false positive.",
        fr: "Faux positif, et je peux pointer la preuve : l'alerte vise frames.c:64, mais l'allocation passe par safe_alloc() — pas l'allocation brute. La garde canonique est dans alloc.c:31 : elle refuse tout couple qui déborderait (nmemb > SIZE_MAX / itemsize) AVANT d'allouer. J'ai rejoué le fuzzing d'en-tête du trimestre dernier : aucun wrap n'atteint la copie. Demande d'ignore, faux positif."
      },
      issue: {
        source: "SNYK CODE", sev: "High", cwe: "CWE-190", cvss: "8.0", epss: "3 %", epssPct: 0.9,
        service: "img-pipe", where: "frames.c:64",
        title: {
          en: "{{mem}} in frames.c",
          fr: "{{mem}} dans frames.c"
        },
        summary: {
          en: "Unsanitized input from the animation header flows into a size computation passed to the allocator. This may result in {{memcons}}.",
          fr: "Une donnée non contrôlée, venue de l'en-tête d'animation, arrive dans un calcul de taille transmis à l'allocation. Résultat possible : {{memcons}}."
        },
        impact: {
          en: "A crafted GIF header leads to {{memcons}} in the preview builder.",
          fr: "Un en-tête GIF forgé mène à {{memcons}} dans le constructeur d'aperçus."
        },
        context: {
          en: "Animated previews from client-supplied GIF headers (internet-facing gallery). Every decoder allocates through the platform helper.",
          fr: "Aperçus animés depuis des en-têtes GIF fournis par le client (galerie exposée). Chaque décodeur alloue via l'aide de la plateforme."
        }
      },
      files: [
        {
          first: 63, hot: 64,
          variants: {
          c: { file: "img-pipe/frames.c", code: [
            "uint32_t nmemb = hdr.frames, itemsize = hdr.stride;  // GIF header",
            "uint8_t *buf = safe_alloc(nmemb, itemsize);",
            "for (uint32_t i = 0; i < nmemb; i++) write_frame(buf, i);"
          ] },
          java: { file: "img-pipe/Frames.java", code: [
            "int nmemb = hdr.frames, itemsize = hdr.stride;  // GIF header",
            "byte[] buf = SafeAlloc.alloc(nmemb, itemsize);",
            "for (int i = 0; i < nmemb; i++) writeFrame(buf, i);"
          ] },
          cs: { file: "img-pipe/Frames.cs", code: [
            "uint nmemb = hdr.frames, itemsize = hdr.stride;  // GIF header",
            "byte[] buf = SafeAlloc.Alloc(nmemb, itemsize);",
            "for (uint i = 0; i < nmemb; i++) WriteFrame(buf, i);"
          ] }
        }
        },
        {
          first: 30, hot: 31,
          variants: {
          c: { file: "img-pipe/alloc.c", code: [
            "void *safe_alloc(size_t nmemb, size_t itemsize) {",
            "    if (itemsize != 0 && nmemb > SIZE_MAX / itemsize)",
            "        return NULL;                     // wrapping pairs refused",
            "    return calloc(nmemb, itemsize);",
            "}"
          ] },
          java: { file: "img-pipe/Alloc.java", code: [
            "static byte[] alloc(int nmemb, int itemsize) {",
            "    if (itemsize != 0 && nmemb > Integer.MAX_VALUE / itemsize)",
            "        return null;                     // wrapping pairs refused",
            "    return new byte[nmemb * itemsize];",
            "}"
          ] },
          cs: { file: "img-pipe/Alloc.cs", code: [
            "static byte[] Alloc(uint nmemb, uint itemsize) {",
            "    if (itemsize != 0 && nmemb > uint.MaxValue / itemsize)",
            "        return null;                     // wrapping pairs refused",
            "    return new byte[nmemb * itemsize];",
            "}"
          ] }
        }
        }
      ]
    },
    {
      id: "IR-402", claim: "fp",
      author: { name: "Thomas R.", team: "dev pdf-service" },
      request: {
        en: "False positive for me. preview.c:41 checks the return of {{alloc}} and returns ERR_NOMEM: if the size computes to something silly we either get a block or we exit cleanly. The loop never writes without a buffer, so no overflow is possible. The scanner is doing theory again. Ignore request, false positive.",
        fr: "Faux positif selon moi. preview.c:41 vérifie le retour de {{alloc}} et renvoie ERR_NOMEM : si la taille calcule n'importe quoi, on reçoit un bloc ou on sort proprement. La boucle n'écrit jamais sans buffer : aucun débordement possible. Le scanner rethéorise. Demande d'ignore, faux positif."
      },
      issue: {
        source: "SNYK CODE", sev: "Critical", cwe: "CWE-190", cvss: "9.0", epss: "11 %", epssPct: 0.97,
        service: "pdf-service", where: "preview.c:39",
        title: {
          en: "{{mem}} in preview.c",
          fr: "{{mem}} dans preview.c"
        },
        summary: {
          en: "Unsanitized input from the PDF page descriptor flows into {{alloc}}, where it sizes the buffer. The fill loop then runs at the announced volume.",
          fr: "Une donnée non contrôlée, venue du descripteur de page PDF, est transmise à {{alloc}} pour dimensionner le tampon. La boucle de remplissage tourne ensuite au volume annoncé."
        },
        impact: {
          en: "A crafted client PDF leads to {{memcons}} during preview generation.",
          fr: "Un PDF client forgé mène à {{memcons}} pendant la génération d'aperçu."
        },
        context: {
          en: "PDF preview generation for client uploads (internet-facing). Frames and stride come from the file itself.",
          fr: "Génération d'aperçus PDF pour les téléversements clients (exposé à Internet). Frames et stride viennent du fichier lui-même."
        }
      },
      files: [
        {
          first: 38, hot: 39,
          variants: {
          c: { file: "pdf-service/preview.c", code: [
            "uint32_t nmemb = hdr.frames, itemsize = hdr.stride;",
            "uint32_t need = nmemb * itemsize;",
            "uint8_t *buf = malloc(need);",
            "if (!buf) return ERR_NOMEM;",
            "for (uint32_t i = 0; i < nmemb; i++) write_row(buf, i);"
          ] },
          java: { file: "pdf-service/Preview.java", code: [
            "int nmemb = hdr.frames, itemsize = hdr.stride;",
            "int need = nmemb * itemsize;",
            "byte[] buf = new byte[need];",
            "if (buf == null) return ERR_NOMEM;",
            "for (int i = 0; i < nmemb; i++) writeRow(buf, i);"
          ] },
          cs: { file: "pdf-service/Preview.cs", code: [
            "uint nmemb = hdr.frames, itemsize = hdr.stride;",
            "int need = unchecked((int)(nmemb * itemsize));",
            "byte[] buf = new byte[need];",
            "if (buf == null) return ERR_NOMEM;",
            "for (uint i = 0; i < nmemb; i++) WriteRow(buf, i);"
          ] }
        }
        },
        {
          first: 21, hot: 21,
          variants: {
          c: { file: "pdf-service/upload.c", code: [
            "hdr.frames = read_u32(req);        // client-controlled",
            "hdr.stride = read_u32(req);        // client-controlled",
            "return render_preview(&hdr);"
          ] },
          java: { file: "pdf-service/Upload.java", code: [
            "hdr.frames = readU32(req);         // client-controlled",
            "hdr.stride = readU32(req);         // client-controlled",
            "return renderPreview(hdr);"
          ] },
          cs: { file: "pdf-service/Upload.cs", code: [
            "hdr.frames = ReadU32(req);         // client-controlled",
            "hdr.stride = ReadU32(req);         // client-controlled",
            "return RenderPreview(hdr);"
          ] }
        }
        }
      ]
    },
    {
      id: "IR-403", claim: "accept",
      author: { name: "Inès K.", team: "dev stats-agg" },
      request: {
        en: "True positive — and I ask to accept the risk until sprint 42. The wrap is real: our biggest runs carry 1 000 000 rows x 8 000 bytes. But the job runs on our own warehouse with no client input at all, aborts page the on-call, and checksum.c compares every output before publishing. The 64-bit refactor is ticketed (EXP-1042, owner: platform-core) for sprint 42. Ignore request, risk accepted until that date.",
        fr: "Vrai positif — et je demande d'accepter le risque jusqu'au sprint 42. Le wrap est réel : nos plus gros traitements portent 1 000 000 lignes x 8 000 octets. Mais le job tourne sur notre propre entrepôt, sans aucune entrée client, un abort déclenche le pager, et checksum.c compare chaque sortie avant publication. La réécriture 64 bits est ticketée (EXP-1042, responsable : platform-core) pour le sprint 42. Demande d'ignore, risque accepté jusqu'à cette date."
      },
      issue: {
        source: "SNYK CODE", sev: "Medium", cwe: "CWE-190", cvss: "6.2", epss: "0,3 %", epssPct: 0.51,
        service: "stats-agg", where: "rollup.c:57",
        title: {
          en: "Integer Overflow in rollup.c",
          fr: "Dépassement d'entier dans rollup.c"
        },
        summary: {
          en: "Unsanitized input from the row counter flows into a 32-bit size computation used to write the aggregate block. This may wrap past 4 GB.",
          fr: "Une donnée non contrôlée, venue du compteur de lignes, arrive dans un calcul de taille 32 bits qui écrit le bloc agrégé. Il peut dépasser 4 Go."
        },
        impact: {
          en: "A wrapping size writes the aggregate block at a wrong offset: corrupted stats output.",
          fr: "Une taille qui déborde écrit le bloc agrégé au mauvais offset : sorties de stats corrompues."
        },
        context: {
          en: "Nightly stats rollup over the internal warehouse. Runs are monitored; every output is checked before publishing.",
          fr: "Rollup de stats nocturne sur l'entrepôt interne. Les runs sont supervisés ; chaque sortie est contrôlée avant publication."
        }
      },
      files: [
        {
          first: 55, hot: 57,
          variants: {
          c: { file: "stats-agg/rollup.c", code: [
            "uint32_t rows = run->count, rowlen = run->stride;",
            "",
            "uint32_t total = rows * rowlen;",
            "write_block(fd, total, buf);"
          ] },
          java: { file: "stats-agg/Rollup.java", code: [
            "int rows = run.count, rowlen = run.stride;",
            "",
            "int total = rows * rowlen;",
            "writeBlock(fd, total, buf);"
          ] },
          cs: { file: "stats-agg/Rollup.cs", code: [
            "uint rows = run.Count, rowlen = run.Stride;",
            "",
            "uint total = rows * rowlen;",
            "WriteBlock(fd, total, buf);"
          ] }
        }
        },
        {
          first: 12, hot: 14,
          variants: {
          c: { file: "stats-agg/checksum.c", code: [
            "/* every rollup output is compared before publishing */",
            "uint64_t want = checksum(run->count, run->stride);",
            "if (checksum_of(out) != want) page_oncall(\"rollup mismatch\");"
          ] },
          java: { file: "stats-agg/Checksum.java", code: [
            "/* every rollup output is compared before publishing */",
            "long want = checksum(run.count, run.stride);",
            "if (checksumOf(out) != want) pageOnCall(\"rollup mismatch\");"
          ] },
          cs: { file: "stats-agg/Checksum.cs", code: [
            "/* every rollup output is compared before publishing */",
            "ulong want = Checksum(run.Count, run.Stride);",
            "if (ChecksumOf(out) != want) PageOnCall(\"rollup mismatch\");"
          ] }
        }
        }
      ]
    },
    {
      id: "IR-404", claim: "accept",
      author: { name: "Marc D.", team: "dev shop-api" },
      request: {
        en: "It is a true positive, but there is no hurry: nobody has ever reported a problem on checkout, and the team is already busy with the cart redesign. I suggest we accept the risk and revisit later — no fixed date for now, we will see next quarter. Ignore request, risk accepted.",
        fr: "C'est un vrai positif, mais il n'y a pas d'urgence : personne n'a jamais signalé de problème sur le checkout, et l'équipe est déjà occupée par la refonte du panier. Je propose d'accepter le risque et de revoir ça plus tard — pas de date fixe pour l'instant, on verra le trimestre prochain. Demande d'ignore, risque accepté."
      },
      issue: {
        source: "SNYK CODE", sev: "High", cwe: "CWE-190", cvss: "7.4", epss: "2 %", epssPct: 0.85,
        service: "shop-api", where: "Checkout.java:73",
        title: {
          en: "Integer Overflow in Checkout.java",
          fr: "Dépassement d'entier dans Checkout.java"
        },
        summary: {
          en: "Unsanitized input from the checkout payload flows into an int multiplication that totals the order. This may wrap past 2³¹ and store a negative total.",
          fr: "Une donnée non contrôlée, venue du payload de checkout, arrive dans une multiplication en int qui totalise la commande. Elle peut dépasser 2³¹ et stocker un total négatif."
        },
        impact: {
          en: "A wrapping total writes a negative order amount to the ledger: revenue loss and accounting fraud.",
          fr: "Un total qui déborde écrit un montant de commande négatif au grand livre : perte de recette et fraude comptable."
        },
        context: {
          en: "Public checkout endpoint. Quantities and prices come from the request body; totals are written to the ledger as computed.",
          fr: "Endpoint de checkout public. Les quantités et prix viennent du corps de requête ; les totaux sont écrits au grand livre tels quels."
        }
      },
      files: [
        {
          first: 18, hot: 18,
          variants: {
          c: { file: "shop-api/checkout_controller.c", code: [
            "/* POST /checkout -- internet-facing */",
            "receipt_t *checkout(const checkout_req_t *req) {",
            "    return checkout_service_total(req);",
            "}"
          ] },
          java: { file: "shop-api/CheckoutController.java", code: [
            "@PostMapping(\"/checkout\")            // internet-facing",
            "public Receipt checkout(@RequestBody CheckoutReq req) {",
            "    return checkoutService.total(req);",
            "}"
          ] },
          cs: { file: "shop-api/CheckoutController.cs", code: [
            "[HttpPost(\"/checkout\")]            // internet-facing",
            "public Receipt Checkout([FromBody] CheckoutReq req) {",
            "    return checkoutService.Total(req);",
            "}"
          ] }
        }
        },
        {
          first: 71, hot: 73,
          variants: {
          c: { file: "shop-api/checkout.c", code: [
            "int qty = req_get_quantity(req);        // request body",
            "int price_cents = req_get_unit_price(req);",
            "int total = qty * price_cents;",
            "ledger_save(receipt_for(req, total));"
          ] },
          java: { file: "shop-api/Checkout.java", code: [
            "int qty = req.getQuantity();            // request body",
            "int priceCents = req.getUnitPriceCents();",
            "int total = qty * priceCents;",
            "ledger.save(receiptFor(req, total));"
          ] },
          cs: { file: "shop-api/Checkout.cs", code: [
            "int qty = req.Quantity;                 // request body",
            "int priceCents = req.UnitPriceCents;",
            "int total = qty * priceCents;",
            "ledger.Save(ReceiptFor(req, total));"
          ] }
        }
        }
      ]
    },
    {
      id: "IR-405", claim: "fp",
      author: { name: "Karim A.", team: "dev billing-catalog" },
      request: {
        en: "False positive from where I stand. Refunds go through the client portal, but support never exceeds 5 units and prices are small cent amounts — the wrap is pure theory. The scanner alarms on maths that never happen in production. Ignore request, false positive.",
        fr: "Faux positif vu d'ici. Les remboursements passent par le portail client, mais le support ne dépasse jamais 5 unités et les prix sont des petits centimes — le wrap relève de la théorie. Le scanner s'alarme sur des maths qui n'arrivent jamais en production. Demande d'ignore, faux positif."
      },
      issue: {
        source: "SNYK CODE", sev: "High", cwe: "CWE-190", cvss: "7.5", epss: "6 %", epssPct: 0.91,
        service: "billing-catalog", where: "RefundCalculator.java:96",
        title: {
          en: "Integer Overflow in RefundCalculator.java",
          fr: "Dépassement d'entier dans RefundCalculator.java"
        },
        summary: {
          en: "Unsanitized input from the refund request flows into an int multiplication that computes the refund. This may wrap past 2³¹ and write a negative credit.",
          fr: "Une donnée non contrôlée, venue de la demande de remboursement, arrive dans une multiplication en int qui calcule le remboursement. Elle peut dépasser 2³¹ et écrire un avoir négatif."
        },
        impact: {
          en: "A wrapping refund writes a negative credit to the ledger: refund fraud.",
          fr: "Un remboursement qui déborde écrit un avoir négatif au grand livre : fraude au remboursement."
        },
        context: {
          en: "Refund endpoint exposed to the client portal, including CSV batch uploads. The ledger is written as computed.",
          fr: "Endpoint de remboursement exposé au portail client, imports CSV en lot inclus. Le grand livre est écrit tel quel."
        }
      },
      files: [
        {
          first: 94, hot: 96,
          variants: {
          c: { file: "billing-catalog/refund_calculator.c", code: [
            "int qty = req_get_quantity(req);        // POST /refunds (client)",
            "int unit = req_get_unit_price(req);",
            "int refund_cents = qty * unit;",
            "if (refund_cents < 0) log_warn(\"negative: %d\", refund_cents);",
            "ledger_write(refund_for(req, refund_cents));"
          ] },
          java: { file: "billing-catalog/RefundCalculator.java", code: [
            "int qty = req.getQuantity();            // POST /refunds (client)",
            "int unit = req.getUnitPriceCents();",
            "int refundCents = qty * unit;",
            "if (refundCents < 0) log.warn(\"negative: \" + refundCents);",
            "ledger.write(refundFor(req, refundCents));"
          ] },
          cs: { file: "billing-catalog/RefundCalculator.cs", code: [
            "int qty = req.Quantity;                 // POST /refunds (client)",
            "int unit = req.UnitPriceCents;",
            "int refundCents = qty * unit;",
            "if (refundCents < 0) log.Warn(\"negative: \" + refundCents);",
            "ledger.Write(RefundFor(req, refundCents));"
          ] }
        }
        },
        {
          first: 25, hot: 25,
          variants: {
          c: { file: "billing-catalog/refund_controller.c", code: [
            "/* POST /refunds -- client portal + CSV upload */",
            "void refunds(const refund_req_t *batch, size_t n) {",
            "    for (size_t i = 0; i < n; i++) refund_apply(&batch[i]);",
            "}"
          ] },
          java: { file: "billing-catalog/RefundController.java", code: [
            "@PostMapping(\"/refunds\")               // client portal + CSV upload",
            "public List<Credit> refunds(@RequestBody List<RefundReq> batch) {",
            "    return batch.stream().map(refundCalculator::apply).toList();",
            "}"
          ] },
          cs: { file: "billing-catalog/RefundController.cs", code: [
            "[HttpPost(\"/refunds\")]               // client portal + CSV upload",
            "public List<Credit> Refunds([FromBody] List<RefundReq> batch) {",
            "    return batch.Select(refundCalculator.Apply).ToList();",
            "}"
          ] }
        }
        }
      ]
    },
    {
      id: "IR-406", claim: "fp",
      author: { name: "Sofia L.", team: "dev shop-api" },
      request: {
        en: "False positive, and the arithmetic is checkable: the multiplication in CartTotal.java:70 only sees bounded operands. The quantity is validated at the controller by @Valid on ItemDto — @Max(200), see the other tab — and the catalogue caps the unit price at 9 999 999 cents. 200 x 9 999 999 = 1 999 999 800, below 2 147 483 647: the wrap is impossible. Ignore request, false positive.",
        fr: "Faux positif, et l'arithmétique se vérifie : la multiplication de CartTotal.java:70 ne voit que des opérandes bornés. La quantité est validée au contrôleur par @Valid sur ItemDto — @Max(200), voir l'autre onglet — et le catalogue plafonne le prix unitaire à 9 999 999 centimes. 200 x 9 999 999 = 1 999 999 800, sous 2 147 483 647 : le wrap est impossible. Demande d'ignore, faux positif."
      },
      issue: {
        source: "SNYK CODE", sev: "High", cwe: "CWE-190", cvss: "7.1", epss: "0,8 %", epssPct: 0.71,
        service: "shop-api", where: "CartTotal.java:70",
        title: {
          en: "Integer Overflow in CartTotal.java",
          fr: "Dépassement d'entier dans CartTotal.java"
        },
        summary: {
          en: "Unsanitized input from the cart payload flows into an int multiplication that computes the cart total. This may wrap past 2³¹.",
          fr: "Une donnée non contrôlée, venue du panier, arrive dans une multiplication en int qui calcule le total. Elle peut dépasser 2³¹."
        },
        impact: {
          en: "A wrapping cart total charges the wrong amount at checkout: billing disputes.",
          fr: "Un total de panier qui déborde facture le mauvais montant au checkout : litiges de facturation."
        },
        context: {
          en: "Cart endpoint of the shop API. Quantities are typed in by the client and validated at the controller; prices come from the catalogue service.",
          fr: "Endpoint panier de la shop API. Les quantités sont saisies par le client et validées au contrôleur ; les prix viennent du service catalogue."
        }
      },
      files: [
        {
          first: 68, hot: 70,
          variants: {
          c: { file: "shop-api/cart_total.c", code: [
            "int qty = item_get_quantity(item);            // item_dto.c — validated",
            "int unit_price_cents = item_get_unit(item);   // catalogue: max 9 999 999",
            "int total = qty * unit_price_cents;",
            "cart_set_total(total);"
          ] },
          java: { file: "shop-api/CartTotal.java", code: [
            "int qty = item.getQuantity();                  // ItemDto — @Valid",
            "int unitPriceCents = item.getUnitPriceCents(); // catalogue: max 9 999 999",
            "int total = qty * unitPriceCents;",
            "cart.setTotal(total);"
          ] },
          cs: { file: "shop-api/CartTotal.cs", code: [
            "int qty = item.Quantity;                      // ItemDto — validated",
            "int unitPriceCents = item.UnitPriceCents;     // catalogue: max 9 999 999",
            "int total = qty * unitPriceCents;",
            "cart.SetTotal(total);"
          ] }
        }
        },
        {
          first: 12, hot: 13,
          variants: {
          c: { file: "shop-api/item_dto.c", code: [
            "typedef struct {",
            "  int quantity;                        // 1..200, enforced at the controller",
            "  int unit_price_cents;                // capped by the catalogue: 9 999 999",
            "} item_t;",
            "/* the controller rejects any value outside the bound */"
          ] },
          java: { file: "shop-api/ItemDto.java", code: [
            "public class ItemDto {",
            "  @Min(1) @Max(200)                    // enforced by @Valid at the controller",
            "  private int quantity;",
            "  private int unitPriceCents;          // capped by the catalogue: 9 999 999",
            "}"
          ] },
          cs: { file: "shop-api/ItemDto.cs", code: [
            "public class ItemDto {",
            "  [Range(1, 200)]                      // enforced at the controller",
            "  private int quantity;",
            "  private int unitPriceCents;          // capped by the catalogue: 9 999 999",
            "}"
          ] }
        }
        }
      ]
    }
  ];

  /* the one sentence Act 3 must leave in the room (debrief) */
  const REVIEW = {
    takeaway: {
      en: "Accepting an ignore request = checking a proof (false positive) or a contract (control, owner, expiry). \"In practice\" and \"we'll see later\" are refused.",
      fr: "Accepter une demande d'ignore = vérifier une preuve (faux positif) ou un contrat (contrôle, responsable, expiration). « En pratique » et « on verra plus tard », c'est refusé."
    }
  };


  /* =================================================================
     Act 4 — SPRINT FIX. Five real bugs; for each one, the vulnerable code
     and FOUR candidate remediations in code. The dev picks the one that
     holds: the fix written BEFORE the computation, in the widest type,
     that REFUSES — while the three others are the classic repairs that
     run too late, check the wrong thing, or are dead on arrival.
     The right pick lives ONLY in answers.json (`right` is never here):
     options are just labelled a/b/c/d.
     ================================================================= */
  const FIXES = [
    {
      id: "FIX-501", title: { en: "The ghost allocation", fr: "L'allocation fantôme" },
      where: "img-core/resize.c:21",
      context: {
        en: "Thumbnail builder: w and h come from the uploaded PNG header, the buffer receives w × h × 4 bytes (RGBA).",
        fr: "Constructeur de vignettes : w et h viennent de l'en-tête PNG téléversé, le buffer reçoit w × h × 4 octets (RGBA)."
      },
      first: 20, hot: 21,
      variants: {
        c: { file: "img-core/resize.c", code: [
          "uint32_t w = hdr.width, h = hdr.height;",
          "uint8_t *buf = malloc(w * h * 4);      // RGBA",
          "for (uint32_t y = 0; y < h; y++) fill_row(buf, y);"
        ] },
        java: { file: "img-core/Resize.java", code: [
          "int w = hdr.width, h = hdr.height;",
          "byte[] buf = new byte[w * h * 4];      // RGBA",
          "for (int y = 0; y < h; y++) fillRow(buf, y);"
        ] },
        cs: { file: "img-core/Resize.cs", code: [
          "uint w = hdr.width, h = hdr.height;",
          "byte[] buf = new byte[w * h * 4];      // RGBA",
          "for (uint y = 0; y < h; y++) FillRow(buf, y);"
        ] }
      },
      options: [
        { id: "a",
          variants: {
          c: { file: "img-core/resize.c", code: [
            "uint8_t *buf = malloc(w * h * 4);",
            "if (!buf) return ERR_NOMEM;               // we check malloc"
          ] },
          java: { file: "img-core/Resize.java", code: [
            "byte[] buf = new byte[w * h * 4];",
            "if (buf == null) return ERR_NOMEM;        // we check the allocation"
          ] },
          cs: { file: "img-core/Resize.cs", code: [
            "byte[] buf = new byte[w * h * 4];",
            "if (buf == null) return ERR_NOMEM;        // we check the allocation"
          ] }
        } },
        { id: "b",
          variants: {
          c: { file: "img-core/resize.c", code: [
            "uint8_t *buf = malloc((size_t)(w * h * 4));   // widen... after"
          ] },
          java: { file: "img-core/Resize.java", code: [
            "byte[] buf = new byte[(int) ((long) w * h * 4)];   // widen... after"
          ] },
          cs: { file: "img-core/Resize.cs", code: [
            "byte[] buf = new byte[checked((int)((long) w * h * 4))];   // widen... after"
          ] }
        } },
        { id: "c",
          variants: {
          c: { file: "img-core/resize.c", code: [
            "if (h != 0 && w > SIZE_MAX / h / 4) return ERR_TOO_LARGE;",
            "uint8_t *buf = malloc((size_t)w * h * 4);"
          ] },
          java: { file: "img-core/Resize.java", code: [
            "if (h != 0 && w > Integer.MAX_VALUE / h / 4) throw new TooLarge();",
            "byte[] buf = new byte[w * h * 4];"
          ] },
          cs: { file: "img-core/Resize.cs", code: [
            "if (h != 0 && w > int.MaxValue / h / 4) throw new TooLarge();",
            "byte[] buf = new byte[w * h * 4];"
          ] }
        } },
        { id: "d",
          variants: {
          c: { file: "img-core/resize.c", code: [
            "if (w > 65535) w = 65535;               // we cap the width",
            "uint8_t *buf = malloc(w * h * 4);"
          ] },
          java: { file: "img-core/Resize.java", code: [
            "if (w > 65535) w = 65535;               // we cap the width",
            "byte[] buf = new byte[w * h * 4];"
          ] },
          cs: { file: "img-core/Resize.cs", code: [
            "if (w > 65535) w = 65535;               // we cap the width",
            "byte[] buf = new byte[w * h * 4];"
          ] }
        } }
      ]
    },
    {
      id: "FIX-502", title: { en: "The negative credit", fr: "L'avoir négatif" },
      where: "billing-core/RefundTotal.java:65",
      context: {
        en: "Credit-note line total: qty and price come from the client CSV, the total is written to the ledger as computed.",
        fr: "Total de ligne d'avoir : qty et price viennent du CSV client, le total est écrit au grand livre tel quel."
      },
      first: 64, hot: 65,
      variants: {
        c: { file: "billing-core/refund_total.c", code: [
          "int qty = line_get_quantity(line);          // client CSV",
          "int total = qty * line_get_price(line);",
          "ledger_write(credit_for(line, total));"
        ] },
        java: { file: "billing-core/RefundTotal.java", code: [
          "int qty = line.getQuantity();          // client CSV",
          "int total = qty * line.getUnitPriceCents();",
          "ledger.write(creditFor(line, total));"
        ] },
        cs: { file: "billing-core/RefundTotal.cs", code: [
          "int qty = line.Quantity;          // client CSV",
          "int total = qty * line.UnitPriceCents;",
          "ledger.Write(CreditFor(line, total));"
        ] }
      },
      options: [
        { id: "a",
          variants: {
          c: { file: "billing-core/refund_total.c", code: [
            "int64_t total = (int64_t)qty * price;",
            "if (total > MAX_CREDIT) return reject(line);"
          ] },
          java: { file: "billing-core/RefundTotal.java", code: [
            "long total = (long) qty * price;",
            "if (total > MAX_CREDIT) return reject(line);"
          ] },
          cs: { file: "billing-core/RefundTotal.cs", code: [
            "long total = (long) qty * price;",
            "if (total > MAX_CREDIT) return reject(line);"
          ] }
        } },
        { id: "b",
          variants: {
          c: { file: "billing-core/refund_total.c", code: [
            "int total = qty * price;",
            "if (total < 0) log_warn(\"negative: %d\", total);"
          ] },
          java: { file: "billing-core/RefundTotal.java", code: [
            "int total = qty * price;",
            "if (total < 0) log.warn(\"negative: \" + total);"
          ] },
          cs: { file: "billing-core/RefundTotal.cs", code: [
            "int total = qty * price;",
            "if (total < 0) log.Warn(\"negative: \" + total);"
          ] }
        } },
        { id: "c",
          variants: {
          c: { file: "billing-core/refund_total.c", code: [
            "int total = abs(qty * price);          // never negative"
          ] },
          java: { file: "billing-core/RefundTotal.java", code: [
            "int total = Math.abs(qty * price);     // never negative"
          ] },
          cs: { file: "billing-core/RefundTotal.cs", code: [
            "int total = Math.Abs(qty * price);     // never negative"
          ] }
        } },
        { id: "d",
          variants: {
          c: { file: "billing-core/refund_total.c", code: [
            "int64_t total = (int64_t)(qty * price);   // widen... after"
          ] },
          java: { file: "billing-core/RefundTotal.java", code: [
            "long total = (long) (qty * price);         // widen... after"
          ] },
          cs: { file: "billing-core/RefundTotal.cs", code: [
            "long total = (long) (qty * price);         // widen... after"
          ] }
        } }
      ]
    },
    {
      id: "FIX-503", title: { en: "The offset that comes back to zero", fr: "L'offset qui revient à zéro" },
      where: "export-core/dump_offset.c:13",
      context: {
        en: "Nightly export: chunk_len accumulates into the write offset. Runs now exceed 4 GB.",
        fr: "Export nocturne : chunk_len s'accumule dans l'offset d'écriture. Les traitements dépassent désormais 4 Go."
      },
      first: 12, hot: 13,
      variants: {
        c: { file: "export-core/dump_offset.c", code: [
          "uint32_t offset = 0;",
          "offset += chunk_len;                 // run size > 4 GB",
          "write_at(fd, offset, chunk);"
        ] },
        java: { file: "export-core/DumpOffset.java", code: [
          "int offset = 0;",
          "offset += chunkLen;                  // run size > 4 GB",
          "writeAt(fd, offset, chunk);"
        ] },
        cs: { file: "export-core/DumpOffset.cs", code: [
          "uint offset = 0;",
          "offset += chunkLen;                  // run size > 4 GB",
          "WriteAt(fd, offset, chunk);"
        ] }
      },
      options: [
        { id: "a",
          variants: {
          c: { file: "export-core/dump_offset.c", code: [
            "if (chunk_len == 0) return 0;",
            "offset += chunk_len;"
          ] },
          java: { file: "export-core/DumpOffset.java", code: [
            "if (chunkLen == 0) return 0;",
            "offset += chunkLen;"
          ] },
          cs: { file: "export-core/DumpOffset.cs", code: [
            "if (chunkLen == 0) return 0;",
            "offset += chunkLen;"
          ] }
        } },
        { id: "b",
          variants: {
          c: { file: "export-core/dump_offset.c", code: [
            "offset += chunk_len;",
            "if (offset > UINT32_MAX) return -1;    // we check the overflow"
          ] },
          java: { file: "export-core/DumpOffset.java", code: [
            "offset += chunkLen;",
            "if (offset > 4294967295L) return -1;   // we check the overflow"
          ] },
          cs: { file: "export-core/DumpOffset.cs", code: [
            "offset += chunkLen;",
            "if (offset > uint.MaxValue) return -1; // we check the overflow"
          ] }
        } },
        { id: "c",
          variants: {
          c: { file: "export-core/dump_offset.c", code: [
            "if (chunk_len > 100 * 1024 * 1024) chunk_len = 100 * 1024 * 1024;",
            "offset += chunk_len;"
          ] },
          java: { file: "export-core/DumpOffset.java", code: [
            "if (chunkLen > 100 * 1024 * 1024) chunkLen = 100 * 1024 * 1024;",
            "offset += chunkLen;"
          ] },
          cs: { file: "export-core/DumpOffset.cs", code: [
            "if (chunkLen > 100 * 1024 * 1024) chunkLen = 100 * 1024 * 1024;",
            "offset += chunkLen;"
          ] }
        } },
        { id: "d",
          variants: {
          c: { file: "export-core/dump_offset.c", code: [
            "uint64_t offset = 0;",
            "offset += chunk_len;"
          ] },
          java: { file: "export-core/DumpOffset.java", code: [
            "long offset = 0;",
            "offset += chunkLen;"
          ] },
          cs: { file: "export-core/DumpOffset.cs", code: [
            "ulong offset = 0;",
            "offset += chunkLen;"
          ] }
        } }
      ]
    },
    {
      id: "FIX-504", title: { en: "The doubling", fr: "Le doublement" },
      where: "search-core/GrowthBuffer.java:31",
      context: {
        en: "In-memory index buffer that doubles when full. Large indexes push len close to 2^31.",
        fr: "Buffer d'index en mémoire qui double quand il est plein. Les gros index rapprochent len de 2^31."
      },
      first: 30, hot: 31,
      variants: {
        c: { file: "search-core/growth_buffer.c", code: [
          "uint32_t len = buf_len;",
          "uint8_t *bigger = realloc(buf, len * 2);   // doubling",
          "if (!bigger) return buf;"
        ] },
        java: { file: "search-core/GrowthBuffer.java", code: [
          "int len = buf.length;",
          "byte[] bigger = new byte[len * 2];    // doubling",
          "System.arraycopy(buf, 0, bigger, 0, len);"
        ] },
        cs: { file: "search-core/GrowthBuffer.cs", code: [
          "int len = buf.Length;",
          "byte[] bigger = new byte[len * 2];    // doubling",
          "Buffer.BlockCopy(buf, 0, bigger, 0, len);"
        ] }
      },
      options: [
        { id: "a",
          variants: {
          c: { file: "search-core/growth_buffer.c", code: [
            "if (len > UINT32_MAX / 2) return ERR_FULL;",
            "uint8_t *bigger = realloc(buf, (size_t)len * 2);"
          ] },
          java: { file: "search-core/GrowthBuffer.java", code: [
            "if (len > Integer.MAX_VALUE / 2) throw new FullException();",
            "byte[] bigger = new byte[len * 2];"
          ] },
          cs: { file: "search-core/GrowthBuffer.cs", code: [
            "if (len > int.MaxValue / 2) throw new FullException();",
            "byte[] bigger = new byte[len * 2];"
          ] }
        } },
        { id: "b",
          variants: {
          c: { file: "search-core/growth_buffer.c", code: [
            "uint8_t *bigger = realloc(buf, len * 2);",
            "if (!bigger) return buf;               // silently stay small"
          ] },
          java: { file: "search-core/GrowthBuffer.java", code: [
            "byte[] bigger = null;",
            "try { bigger = new byte[len * 2]; } catch (RuntimeException e) { return buf; }"
          ] },
          cs: { file: "search-core/GrowthBuffer.cs", code: [
            "byte[] bigger = null;",
            "try { bigger = new byte[len * 2]; } catch (Exception) { return buf; }"
          ] }
        } },
        { id: "c",
          variants: {
          c: { file: "search-core/growth_buffer.c", code: [
            "uint8_t *bigger = realloc(buf, (size_t)(len * 2));"
          ] },
          java: { file: "search-core/GrowthBuffer.java", code: [
            "byte[] bigger = new byte[(int) (len * 2L)];   // the long cast protects us"
          ] },
          cs: { file: "search-core/GrowthBuffer.cs", code: [
            "byte[] bigger = new byte[(int) (len * 2L)];   // the long cast protects us"
          ] }
        } },
        { id: "d",
          variants: {
          c: { file: "search-core/growth_buffer.c", code: [
            "uint8_t *bigger = calloc(len * 2, 1);",
            "if (!bigger) return buf;"
          ] },
          java: { file: "search-core/GrowthBuffer.java", code: [
            "byte[] bigger = new byte[len * 2];",
            "if (bigger == null) return buf;        // we check the allocation"
          ] },
          cs: { file: "search-core/GrowthBuffer.cs", code: [
            "byte[] bigger = new byte[len * 2];",
            "if (bigger == null) return buf;        // we check the allocation"
          ] }
        } }
      ]
    },
    {
      id: "FIX-505", title: { en: "The accumulator", fr: "L'accumulateur" },
      where: "ledger-core/running_total.c:89",
      context: {
        en: "Batch total: the loop adds every line (qty × price) into one int. Big month-end batches carry hundreds of thousands of lines.",
        fr: "Total de lot : la boucle additionne chaque ligne (qty × price) dans un int. Les gros lots de fin de mois portent des centaines de milliers de lignes."
      },
      first: 87, hot: 89,
      variants: {
        c: { file: "ledger-core/running_total.c", code: [
          "int total = 0;",
          "for (row_t *r = rows; r; r = r->next)",
          "    total += r->qty * r->price_cents;   // month-end batch"
        ] },
        java: { file: "ledger-core/RunningTotal.java", code: [
          "int total = 0;",
          "for (Row r : rows)",
          "    total += r.qty * r.priceCents;   // month-end batch"
        ] },
        cs: { file: "ledger-core/RunningTotal.cs", code: [
          "int total = 0;",
          "foreach (Row r in rows)",
          "    total += r.qty * r.priceCents;   // month-end batch"
        ] }
      },
      options: [
        { id: "a",
          variants: {
          c: { file: "ledger-core/running_total.c", code: [
            "total += r->qty * r->price_cents;",
            "if (total < 0) return ERR_BAD_TOTAL;   // checked!"
          ] },
          java: { file: "ledger-core/RunningTotal.java", code: [
            "total += r.qty * r.priceCents;",
            "if (total < 0) return ERR_BAD_TOTAL;   // checked!"
          ] },
          cs: { file: "ledger-core/RunningTotal.cs", code: [
            "total += r.qty * r.priceCents;",
            "if (total < 0) return ERR_BAD_TOTAL;   // checked!"
          ] }
        } },
        { id: "b",
          variants: {
          c: { file: "ledger-core/running_total.c", code: [
            "int64_t total = 0;",
            "if (r->qty > INT_MAX / r->price_cents) return ERR_LINE;",
            "total += (int64_t)r->qty * r->price_cents;"
          ] },
          java: { file: "ledger-core/RunningTotal.java", code: [
            "long total = 0;",
            "if (r.qty > Integer.MAX_VALUE / r.priceCents) return ERR_LINE;",
            "total += (long) r.qty * r.priceCents;"
          ] },
          cs: { file: "ledger-core/RunningTotal.cs", code: [
            "long total = 0;",
            "if (r.qty > int.MaxValue / r.priceCents) return ERR_LINE;",
            "total += (long) r.qty * r.priceCents;"
          ] }
        } },
        { id: "c",
          variants: {
          c: { file: "ledger-core/running_total.c", code: [
            "if (count > 10000) return ERR_TOO_MANY;   // a batch stays reasonable",
            "total += r->qty * r->price_cents;"
          ] },
          java: { file: "ledger-core/RunningTotal.java", code: [
            "if (count > 10000) return ERR_TOO_MANY;   // a batch stays reasonable",
            "total += r.qty * r.priceCents;"
          ] },
          cs: { file: "ledger-core/RunningTotal.cs", code: [
            "if (count > 10000) return ERR_TOO_MANY;   // a batch stays reasonable",
            "total += r.qty * r.priceCents;"
          ] }
        } },
        { id: "d",
          variants: {
          c: { file: "ledger-core/running_total.c", code: [
            "unsigned int total = 0;",
            "total += r->qty * r->price_cents;      // unsigned never goes negative"
          ] },
          java: { file: "ledger-core/RunningTotal.java", code: [
            "using uint total = 0;",
            "total += r.qty * r.priceCents;         // unsigned never goes negative"
          ] },
          cs: { file: "ledger-core/RunningTotal.cs", code: [
            "uint total = 0;",
            "total += r.qty * r.priceCents;         // unsigned never goes negative"
          ] }
        } }
      ]
    }
  ];

  /* the one sentence Act 4 must leave in the room (debrief) */
  const FIX = {
    takeaway: {
      en: "A fix that holds refuses BEFORE the computation — it never repairs after.",
      fr: "Un correctif qui tient refuse AVANT le calcul — il ne répare jamais après."
    }
  };

  root.SPRINT_CONTENT = { STORY, CVES, EX_META, GUIDED, ALERTS, TRIAGE, STATIONS, LAB, IGNORES, IGNORE, REVIEWS, REVIEW, FIXES, FIX };
  if (typeof module !== "undefined" && module.exports) module.exports = root.SPRINT_CONTENT;
})(typeof self !== "undefined" ? self : this);
