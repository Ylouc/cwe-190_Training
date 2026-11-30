"use strict";
/* =====================================================================
   Ambassador Sprint — i18n (UI chrome). Long learning content lives in
   content.js (bilingual objects). Usage: t("key") / t("key", {n: 3}).
   EN is the source language, FR the translation. Toggle persists.
   ===================================================================== */
(function (root) {
  const STR = {

    /* ---------- top bar ---------- */
    "brand.sub":            { en: "CWE-190 · Training · v{v}", fr: "CWE-190 · Formation · v{v}" },
    "tab.understand":       { en: "Understand", fr: "Comprendre" },
    "tab.triage":           { en: "Triage", fr: "Triage" },
    "tab.fp":               { en: "FP ticket", fr: "Ticket FP" },
    "tab.accept":           { en: "Acceptances", fr: "Acceptations" },
    "tab.fix":              { en: "Fix sprint", fr: "Sprint fix" },
    "tab.locked":           { en: "Next iteration", fr: "Prochaine itération" },
    "chip.nameTitle":       { en: "Change your name (in the hero below)", fr: "Changer votre nom (ci-dessous)" },
    "chip.scoreTitle":      { en: "Your confidence score — managed by the server", fr: "Votre score de confiance — géré par le serveur" },
    "btn.theme":            { en: "Switch light/dark", fr: "Basculer clair/sombre" },
    "btn.lang":             { en: "Switch to French", fr: "Passer en anglais" },
    "btn.plat":             { en: "🔐 Platform", fr: "🔐 Plateforme" },
    "btn.platOn":           { en: "🔓 Platform", fr: "🔓 Plateforme" },
    "btn.platTitle":        { en: "Unlock the platform (facilitator)", fr: "Déverrouiller la plateforme (animateur)" },

    /* ---------- hero ---------- */
    "hero.title1":          { en: "Understand", fr: "Comprendre" },
    "hero.lead":            { en: "A vulnerability is understood by <b>triggering it</b>. Start with the incident below — 2 minutes of story — then the tools become obvious.", fr: "On comprend une vulnérabilité en la <b>déclenchant</b>. Commencez par l'incident ci-dessous — 2 minutes d'histoire — puis les mécanismes deviennent évidents." },
    "hero.namePh":          { en: "Your name (e.g. Gas)", fr: "Votre nom (ex. Gas)" },
    "hero.save":            { en: "Save", fr: "Enregistrer" },
    "hero.ringLab":         { en: "Progress", fr: "Progression" },
    "hero.ringDen":         { en: "/5 challenges", fr: "/5 défis" },
    "hero.conf":            { en: "Confidence", fr: "Confiance" },
    "hero.reset":           { en: "↻ Reset my score", fr: "↻ Réinitialiser mon score" },
    "hero.greet":           { en: "Welcome, {name} — the incident is below.", fr: "Bienvenue, {name} — l'incident est ci-dessous." },
    "hero.meta1":           { en: "Training sheet · CWE-190", fr: "Fiche de formation · CWE-190" },
    "hero.meta2":           { en: "Act 00 — Understand", fr: "Acte 00 — Comprendre" },
    "hero.meta3":           { en: "Scale 1:1 · Rev {v}", fr: "Échelle 1:1 · Rév {v}" },
    "hero.meta4":           { en: "Sheet 01 / 06", fr: "Fiche 01 / 06" },

    /* ---------- act 0 : the data path scene ---------- */
    "a0.h":                 { en: "The data path", fr: "La ligne de données" },
    "a0.p":                 { en: "Follow the number: from the CSV… to the neighbour's block. Click a station (or use ← →).", fr: "Suivez le nombre : du CSV… jusqu'à chez le voisin. Cliquez une station (ou ← →)." },

    /* ---------- Act 0 scene (v4 — chapters) ---------- */
    "a0.scene.skip":        { en: "skip ▸", fr: "passer ▸" },
    "a0.scene.replay":      { en: "↻ replay", fr: "↻ rejouer" },
    "a0.scene.begin":       { en: "Start decision 1 →", fr: "Commencer la décision 1 →" },
    "a0.scene.bet":         { en: "Decision 1 — bet the bound", fr: "Décision 1 — misez sur la borne" },
    "a0.scene.guard":       { en: "Decision 2 — protect the neighbour", fr: "Décision 2 — protégez le voisin" },
    "a0.scene.verify":      { en: "Verify", fr: "Vérifier" },
    "a0.scene.verifyAgain": { en: "Verify another line", fr: "Tester une autre ligne" },
    "a0.scene.continue":    { en: "Continue →", fr: "Continuer →" },
    "a0.scene.place":       { en: "Drag the guard card onto a slot — or click a slot.",
                              fr: "Glissez la carte de la garde vers un emplacement — ou cliquez-le." },
    "a0.scene.placed":      { en: "Guard placed here. Run the consequence.",
                              fr: "Garde posée ici. Lancer la conséquence." },
    "a0.scene.reasonDone":  { en: "First: watch (or skip) the demo.", fr: "D'abord : regardez (ou passez) la démo." },
    "a0.scene.reasonBet":   { en: "First: place the cursor and verify.", fr: "D'abord : placez le curseur et vérifiez." },
    "a0.scene.reasonPlace": { en: "First: place the guard and run the consequence.", fr: "D'abord : posez la garde et lancez la conséquence." },
    "a0.scene.reasonQcm":   { en: "First: answer the check above.", fr: "D'abord : répondez au contrôle ci-dessus." },
    "a0.scene.submitQ":     { en: "Answer", fr: "Répondre" },
    "a0.scene.correct":     { en: "Correct ✓", fr: "Exact ✓" },
    "a0.scene.wrong":       { en: "Not that one — the machine just showed why.", fr: "Pas celle-là — la machine vient de montrer pourquoi." },
    "a0.scene.practice":    { en: "Practice mode — playable, not scored.", fr: "Mode practice — jouable, non noté." },
    "a0.scene.pts":         { en: "pts", fr: "pts" },
    "a0.scene.decPts":      { en: "decision", fr: "décision" },
    "a0.scene.total":       { en: "Scene score", fr: "Score de la scène" },
    "a0.scene.endNote":     { en: "Statement & walkthrough happen at the debrief.", fr: "Relevé détaillé et restitution au débrief." },

    /* ---------- steppath ---------- */
    "step.incident":        { en: "The incident", fr: "L'incident" },
    "step.register":        { en: "The register", fr: "Le registre" },
    "step.alloc":           { en: "The allocation", fr: "L'allocation" },
    "step.proof":           { en: "Proof from the wild", fr: "Preuves du réel" },
    "step.exercises":       { en: "Exercises", fr: "Exercices" },
    "step.path":            { en: "Learning path", fr: "Parcours" },

    /* ---------- module 0 : incident ---------- */
    "m0.h":                 { en: "Friday's incident", fr: "L'incident du vendredi" },
    "m0.p":                 { en: "Context first, mechanics second. Four screens, nothing to type.", fr: "D'abord le contexte, ensuite la mécanique. Quatre écrans, rien à saisir." },
    "m0.prev":              { en: "← Back", fr: "← Retour" },
    "m0.next":              { en: "Next →", fr: "Suivant →" },
    "m0.end":               { en: "End of the incident", fr: "Fin de l'incident" },
    "m0.refTag":            { en: "Refresher · optional", fr: "Rappel · optionnel" },
    "m0.refTitle":          { en: "📊 Binary & the sign — 30 seconds", fr: "📊 Le binaire et le signe — 30 secondes" },
    "m0.refClose":          { en: "The 32-bit register of this page is the <b>same machine</b>, scaled up: bit 31 is the sign bit, and any stored value ≥ 2 147 483 648 is read as <b>value − 2^32</b> — the wrap that flipped the invoice negative in the incident.", fr: "Le registre 32 bits de cette page est la <b>même machine</b>, en plus grand : le bit 31 est le bit de signe, et toute valeur stockée ≥ 2 147 483 648 est lue comme <b>valeur − 2^32</b> — le dépassement qui a rendu la facture négative dans l'incident." },
    "m0.cta":               { en: "Next — the register →", fr: "Suivant — le registre →" },
    "m0.error":             { en: "Display hiccup", fr: "Coupure d'affichage" },
    "m0.errorHint":         { en: "Use Back/Next — the incident continues.", fr: "Utilisez Retour/Suivant — l'incident continue." },

    /* ---------- binary refresher ---------- */
    "bin.head1":            { en: "① Each position is a <b>power of two</b> — click the bits:", fr: "① Chaque position est une <b>puissance de deux</b> — cliquez sur les bits :" },
    "bin.sum0":             { en: "no bit lit — value 0", fr: "aucun bit allumé — valeur 0" },
    "bin.sum":              { en: "② the stored value = sum of lit powers : <b>{sum}</b>", fr: "② la valeur stockée = somme des puissances allumées : <b>{sum}</b>" },
    "bin.signedNeg":        { en: "③ signed (int8) = {u} − 256 = <b class='neg'>{s}</b> — bit 7 lit means the value reads in the negative half (−128 … −1)", fr: "③ signé (int8) = {u} − 256 = <b class='neg'>{s}</b> — le bit 7 allumé lit la valeur dans la moitié négative (−128 … −1)" },
    "bin.signedPos":        { en: "③ bit 7 off: the value reads positive (0 … 127) — unsigned and signed agree here", fr: "③ bit 7 éteint : la valeur est lue positive (0 … 127) — non signé et signé s'accordent ici" },
    "bin.lineHead":         { en: "④ Where the register sits on the whole 0-255 line:", fr: "④ Où se situe le registre sur la droite complète 0-255 :" },
    "bin.z0":               { en: "0 → positive", fr: "0 → positif" },
    "bin.z1":               { en: "127 | −128", fr: "127 | −128" },
    "bin.z2":               { en: "255 = −1", fr: "255 = −1" },
    "bin.hint":             { en: "Flip bit 7 and watch the left sum stay <b>exactly the same</b> while the signed reading collapses: that's the sign mechanic. In the story, \"−256\" happened because a 32-bit register keeps only the low 32 bits of anything bigger.", fr: "Inversez le bit 7 : la somme de gauche reste <b>exactement la même</b> pendant que la lecture signée s'effondre : c'est la mécanique du signe. Dans l'histoire, « −256 » vient du fait qu'un registre 32 bits ne garde que les 32 bits de poids faible." },

    /* ---------- module 1 : register (guided) ---------- */
    "m1.h":                 { en: "The integer register", fr: "Le registre entier" },
    "m1.p":                 { en: "The CPU computes the exact product. The type you pick, it <b>truncates</b>. Guided tour below — one action at a time.", fr: "Le CPU calcule le produit exact. C'est le type choisi qui <b>tronque</b>. Visite guidée ci-dessous — une action à la fois." },
    "m1.qlab":              { en: "quantity", fr: "quantité" },
    "m1.unit":              { en: "units", fr: "unités" },
    "m1.plab":              { en: "unit price", fr: "prix unitaire" },
    "m1.cents":             { en: "cents", fr: "centimes" },
    "m1.typeLab":           { en: "Register type", fr: "Type de registre" },
    "m1.t.i32":             { en: "int 32 <small>signed</small>", fr: "int 32 <small>signé</small>" },
    "m1.t.u32":             { en: "uint32 <small>size_t</small>", fr: "uint32 <small>size_t</small>" },
    "m1.t.i64":             { en: "long 64 <small>signed</small>", fr: "long 64 <small>signé</small>" },
    "m1.scen1":             { en: "▶ The negative invoice", fr: "▶ La facture négative" },
    "m1.scen2":             { en: "▶ The type that protects", fr: "▶ Le type qui protège" },
    "m1.bitsCap":           { en: "<b>32-bit</b> register — exact product {exact}. Left of bit 31: the <b>lost bits</b> (truncated modulo 2³²).", fr: "Registre <b>32 bits</b> — produit exact {exact}. À gauche du bit 31 : les <b>bits perdus</b> (tronqués modulo 2³²)." },
    "m1.bitsCap64":         { en: "<b>64-bit</b> register — bounds ±9.22 × 10^18: this product fits effortlessly. The wrap would need an astronomically large product.", fr: "Registre <b>64 bits</b> — bornes ±9,22 × 10^18 : ce produit tient sans effort. Le dépassement demanderait un produit astronomique." },
    "m1.bits32only":        { en: "Bits are displayed for 32-bit registers only — that's where the overflows of this training live.", fr: "Les bits s'affichent pour les registres 32 bits seuls — c'est là que vivent les overflows de cette formation." },
    "m1.bcap":              { en: "32-bit register — leftmost is the most significant bit, and <b>bit 31 is the sign bit</b> (in signed int).", fr: "Registre 32 bits — tout à gauche le bit de poids fort, et <b>le bit 31 est le bit de signe</b> (en int signé)." },
    "m1.legend1":           { en: "bit set", fr: "bit à 1" },
    "m1.legend2":           { en: "bit 31 = sign", fr: "bit 31 = signe" },
    "m1.legend3":           { en: "lost bits (mod 2³²)", fr: "bits perdus (mod 2³²)" },
    "m1.r.exact":           { en: "Exact mathematical product", fr: "Produit mathématique exact" },
    "m1.r.stored":          { en: "What the machine stores", fr: "Ce que la machine stocke" },
    "m1.r.hex":             { en: "Register in hex", fr: "Le registre en hexa" },
    "m1.r.invoice":         { en: "The invoice in €", fr: "La facture en €" },
    "m1.verdictOk":         { en: "✔ No overflow — the {label} register ({width}) holds the product.", fr: "✔ Pas d'overflow — le registre {label} ({width}) contient le produit." },
    "m1.verdictBad":        { en: "⚠ OVERFLOW — the exact product ({exact}) does not fit in {label}. {detail} What the program stores is no longer the product — everything downstream computes on a false value.", fr: "⚠ OVERFLOW — le produit exact ({exact}) ne tient pas dans {label}. {detail} Ce que le programme stocke n'est plus le produit : tout ce qui suit calcule sur une valeur fausse." },
    "m1.d.u32":             { en: "The register truncates modulo 2^32: the product “wraps back” toward zero.", fr: "Le registre tronque modulo 2^32 : le produit « revient » vers zéro." },
    "m1.d.i32":             { en: "The bits beyond the register are lost, and <b>bit 31 (the sign bit)</b> flips the product negative — watch it turn red.", fr: "Les bits au-delà du registre sont perdus, et <b>le bit 31 (bit de signe)</b> rend le produit négatif — regardez-le passer au rouge." },
    "m1.d.i64":             { en: "The 64-bit register absorbs this product effortlessly: choosing the right type is the first remedy.", fr: "Le registre 64 bits absorbe ce produit sans effort : bien choisir le type est le premier remède." },
    "m1.invoiceGood":       { en: "+{amount} €", fr: "+{amount} €" },
    "m1.invoiceBad":        { en: "(corrupted amount)", fr: "(montant corrompu)" },
    "m1.cta":               { en: "Next — the allocation →", fr: "Suivant — l'allocation →" },
    "m1.blab":              { en: "31 ← most significant · least significant → 0", fr: "31 ← poids fort · poids faible → 0" },

    /* ---------- module 1 guided steps ---------- */
    "g.showMe":             { en: "▶ Show me", fr: "▶ Montre-moi" },
    "g.next":               { en: "Next step →", fr: "Étape suivante →" },
    "g.finish":             { en: "Finish → free play", fr: "Terminer → mode libre" },
    "g.free":               { en: "Free play unlocked", fr: "Mode libre débloqué" },
    "g.done":               { en: "✓ Step done — answer the question to continue", fr: "✓ Étape faite — répondez pour continuer" },
    "g.locked":             { en: "Answer the question above to continue", fr: "Répondez à la question ci-dessus pour continuer" },
    "g.qOk":                { en: "✔ Correct — you can move on.", fr: "✔ Exact — vous pouvez avancer." },
    "g.qKo":                { en: "✘ Not yet — reread the step, then try again.", fr: "✘ Pas encore — relisez l'étape, puis réessayez." },
    "g.step":               { en: "Step {n} / {total}", fr: "Étape {n} / {total}" },

    /* ---------- module 2 : allocation (guided) ---------- */
    "m2.h":                 { en: "The <code>malloc(nmemb × itemsize)</code> allocation", fr: "L'allocation <code>malloc(nmemb × itemsize)</code>" },
    "m2.p":                 { en: "The heap grants what the <b>truncated register</b> says — not what you need. Guided tour below, then free play.", fr: "Le heap accorde ce que dit le <b>registre tronqué</b> — pas ce dont vous avez besoin. Visite guidée ci-dessous, puis mode libre." },
    "m2.goal":              { en: "🎯 <b>Goal:</b> make malloc() hand out a block <b>smaller</b> than the data written into it — sizes above 2^32 bytes wrap. Slide, watch, then add the guard.", fr: "🎯 <b>Objectif :</b> faire donner à malloc() un bloc <b>plus petit</b> que les données écrites dedans — au-delà de 2^32 octets, ça dépasse. Déplacez, observez, puis ajoutez la garde." },
    "m2.mallocBtn":         { en: "malloc(4000)", fr: "malloc(4000)" },
    "m2.nmemb":             { en: "nmemb", fr: "nmemb" },
    "m2.rows":              { en: "rows requested", fr: "lignes demandées" },
    "m2.itemsize":          { en: "itemsize", fr: "itemsize" },
    "m2.bpr":               { en: "bytes / row", fr: "octets / ligne" },
    "m2.guard":             { en: "Enable the guard <code>if (itemsize && nmemb > SIZE_MAX / itemsize)</code>", fr: "Activer la garde <code>if (itemsize && nmemb > SIZE_MAX / itemsize)</code>" },
    "m2.scen1":             { en: "▶ The malloc(0) ghost", fr: "▶ Le fantôme malloc(0)" },
    "m2.scen2":             { en: "▶ The guard that saves", fr: "▶ La garde qui sauve" },
    "m2.c.exact":           { en: "Exact product", fr: "Produit exact" },
    "m2.c.block":           { en: "Allocated block", fr: "Bloc alloué" },
    "m2.c.written":         { en: "Rows written", fr: "Lignes écrites" },
    "m2.c.oob":             { en: "Written out of block", fr: "Écrit hors bloc" },
    "m2.mid.edge":          { en: "— edge at row {row} · block {b} B —", fr: "— limite à la ligne {row} · bloc {b} O —" },
    "m2.mid.none":          { en: "no block granted", fr: "aucun bloc accordé" },
    "m2.mid.fits":          { en: "block = need — everything fits", fr: "bloc = besoin — tout tient" },
    "m2.need":              { en: "need : {rows} rows · {bytes} B", fr: "besoin : {rows} lignes · {bytes} O" },
    "m2.lg1":               { en: "allocated · written", fr: "alloué · écrit" },
    "m2.lg2":               { en: "written beyond the block", fr: "écrit au-delà du bloc" },
    "m2.lg3":               { en: "never reached", fr: "jamais atteint" },
    "m2.play":              { en: "▶ Simulate", fr: "▶ Simuler" },
    "m2.resume":            { en: "▶ Resume", fr: "▶ Reprendre" },
    "m2.pause":             { en: "⏸ Pause", fr: "⏸ Pause" },
    "m2.oneIter":           { en: "⏭ one iteration", fr: "⏭ une itération" },
    "m2.replay":            { en: "↻ replay", fr: "↻ rejouer" },
    "m2.iterOf":            { en: "iteration {done} / {total}", fr: "itération {done} / {total}" },
    "m2.iterGuard":         { en: "guard on · 0 iterations", fr: "garde active · 0 itération" },
    "m2.void":              { en: "✔ NULL — no block granted", fr: "✔ NULL — aucun bloc accordé" },
    "m2.victim":            { en: "victim block — session keys", fr: "bloc voisin — clés de session" },
    "m2.victimOk":          { en: "intact", fr: "intact" },
    "m2.victimBad":         { en: "{n} bytes corrupted", fr: "{n} octets corrompus" },
    "m2.victimNext":        { en: "I see it →", fr: "J'ai vu →" },
    "m2.cta":               { en: "Next — proof from the wild →", fr: "Suivant — preuves du réel →" },

    /* ---------- module 2 narrations ---------- */
    "narr.cpu":             { en: "⚙ <b>The CPU computes nmemb × itemsize</b> in a 32-bit register — one clock cycle; the exact product exists. Watch what happens next.", fr: "⚙ <b>Le CPU calcule nmemb × itemsize</b> dans un registre 32 bits — un cycle d'horloge ; le produit exact existe. Regardez la suite." },
    "narr.alloc":           { en: "🏦 malloc receives this <b>truncated register</b> — {wrap} bytes, not the {prod} the table needs. The heap grants the green block, the loop runs: <b>{n} iterations</b>, like in production — but slowed down.{wrapMsg}", fr: "🏦 malloc reçoit ce <b>registre tronqué</b> — {wrap} octets, pas les {prod} dont la table a besoin. Le heap accorde le bloc vert, la boucle tourne : <b>{n} itérations</b>, comme en production — mais au ralenti.{wrapMsg}" },
    "narr.wrapMsg":         { en: " This product needs <b>bit 32</b> — the register stops at bit 31: everything beyond is dropped.", fr: " Ce produit a besoin du <b>bit 32</b> — le registre s'arrête au bit 31 : tout le reste est jeté." },
    "narr.guard":           { en: "🛡 The <b>canonical guard</b> runs BEFORE the allocation: SIZE_MAX / itemsize = {limit} &lt; nmemb ({n}) → malloc returns <b>NULL</b>. No undersized block, no out-of-bounds write, no corruption. This is the pattern the scanner doesn't recognize — the one you cite in FP tickets.", fr: "🛡 La <b>garde canonique</b> tourne AVANT l'allocation : SIZE_MAX / itemsize = {limit} &lt; nmemb ({n}) → malloc renvoie <b>NULL</b>. Pas de bloc sous-dimensionné, pas d'écriture hors bloc, pas de corruption. C'est le motif que le scanner ne reconnaît pas — celui que vous citez dans les tickets FP." },
    "narr.oob":             { en: "💥 First write <b>OUTSIDE the block</b>! Iteration {it} just overwrote memory right behind the block — and the loop keeps going, iteration after iteration.", fr: "💥 Première écriture <b>HORS du bloc</b> ! L'itération {it} vient d'écraser la mémoire juste derrière le bloc — et la boucle continue, itération après itération." },
    "narr.end":             { en: "☠ LOOP OVER. {written} iterations, of which {oob} were written outside the block. In production this took milliseconds — and the heap is corrupted (CWE-190 → CWE-122).", fr: "☠ FIN DE BOUCLE. {written} itérations, dont {oob} écrites hors du bloc. En production cela prend des millisecondes — et le heap est corrompu (CWE-190 → CWE-122)." },
    "narr.victim":          { en: "🧯 The writes past the edge land in the <b>neighbour block</b> — data that belongs to someone else. Here: session keys. Nothing crashes: the corruption is silent, discovered much later.", fr: "🧯 Les écritures au-delà de la limite tombent dans le <b>bloc voisin</b> — des données qui appartiennent à quelqu'un d'autre. Ici : des clés de session. Aucun crash : la corruption est silencieuse, découverte bien plus tard." },
    "narr.guardVerdictOk":  { en: "✔ <b>ALLOCATION REFUSED</b> by the guard — the bug is neutralized before it bites. Hatched zone: what would have been written out of block without the guard.", fr: "✔ <b>ALLOCATION REFUSÉE</b> par la garde — le bug est neutralisé avant de mordre. Zone hachurée : ce qui aurait été écrit hors bloc sans la garde." },
    "narr.allocVerdict":    { en: "Block granted: <b>{wrap} bytes</b> · real need: {prod} bytes — the simulation starts.", fr: "Bloc accordé : <b>{wrap} octets</b> · besoin réel : {prod} octets — la simulation démarre." },
    "narr.endBad":          { en: "⚠ {oob} rows written <b>OUTSIDE the block</b> → heap corruption (CWE-190 → CWE-122). This is backlog alert AL-1082 — and the pattern of CVE-2023-4863.", fr: "⚠ {oob} lignes écrites <b>HORS du bloc</b> → corruption du heap (CWE-190 → CWE-122). C'est l'alerte AL-1082 du backlog — et le motif de CVE-2023-4863." },
    "narr.endOk":           { en: "✔ Every row fits inside the block: no overflow, this time.", fr: "✔ Chaque ligne tient dans le bloc : pas d'overflow, cette fois." },

    /* ---------- module 2 code panel ---------- */
    "code.alloc":           { en: "Allocation (the size computation happens FIRST)", fr: "Allocation (le calcul de taille se fait AVANT)" },
    "code.loop":            { en: "Write loop (production volume)", fr: "Boucle d'écriture (volume de production)" },
    "code.garde":           { en: "The canonical guard — hover each term", fr: "La garde canonique — survolez chaque terme" },
    "code.g.itemsize":      { en: "itemsize — guards the division below against division by zero.", fr: "itemsize — protège la division ci-dessous contre la division par zéro." },
    "code.g.sizemax":       { en: "SIZE_MAX — the biggest size a register can represent (2^32 − 1 here).", fr: "SIZE_MAX — la plus grande taille représentable (2^32 − 1 ici)." },
    "code.g.div":           { en: "nmemb > SIZE_MAX / itemsize — written as a DIVISION: it cannot overflow, unlike nmemb × itemsize. This is the exact question “does the product fit?”.", fr: "nmemb > SIZE_MAX / itemsize — écrit en DIVISION : elle ne peut pas déborder, contrairement à nmemb × itemsize. C'est exactement la question « le produit tient-il ? »." },
    "code.g.null":          { en: "malloc returns NULL — check it and fail cleanly.", fr: "malloc renvoie NULL — à vérifier pour échouer proprement." },

    /* ---------- module 3 : proof ---------- */
    "m3.h":                 { en: "Proof from the wild", fr: "Preuves du réel" },
    "m3.p":                 { en: "Two CVEs living exactly the mechanics you just played.", fr: "Deux CVE qui vivent exactement la mécanique que vous venez de jouer." },
    "m3.directive":         { en: "Two real stories, one minute each — they will pay off directly in the exercises below.", fr: "Deux histoires réelles, une minute chacune — elles paieront directement dans les exercices ci-dessous." },
    "m3.cta":               { en: "Next — the exercises →", fr: "Suivant — les exercices →" },

    /* ---------- module 4 : exercises ---------- */
    "m4.h":                 { en: "Exercises (5 challenges = +10 confidence)", fr: "Exercices (5 défis = +10 de confiance)" },
    "m4.p":                 { en: "Validated by the server — your answers count, and nobody can read the solutions in the page source. Every success adds to your score.", fr: "Validés par le serveur — vos réponses comptent, et personne ne lit les solutions dans la page. Chaque succès ajoute à votre score." },
    "m4.directive":         { en: "Five challenges, +2 each, hints under every prompt — your answers are checked by the server.", fr: "Cinq défis, +2 chacun, des indices sous chaque énoncé — vos réponses sont vérifiées par le serveur." },
    "m4.cta":               { en: "Done — check your learning path →", fr: "Terminé — consultez votre parcours →" },
    "ex.pts":               { en: "+2 confidence", fr: "+2 confiance" },
    "ex.todo":              { en: "to do", fr: "à faire" },
    "ex.solved":            { en: "Solved ✓", fr: "Résolu ✓" },
    "ex.okPill":            { en: "✓ +2", fr: "✓ +2" },
    "ex.submit":            { en: "Submit my answer", fr: "Soumettre ma réponse" },
    "ex.wait":              { en: "…", fr: "…" },
    "ex.correct":           { en: "Correct ✓", fr: "Correct ✓" },
    "ex.numPh":             { en: "e.g. 12345", fr: "ex. 12345" },
    "ex.numHint":           { en: "integer, in cents", fr: "entier, en centimes" },
    "ex.pick":              { en: "Pick an answer.", fr: "Choisissez une réponse." },
    "ex.intOnly":           { en: "Enter valid integers (≥ 1).", fr: "Saisissez des entiers valides (≥ 1)." },
    "ex.numOnly":           { en: "Enter a number (e.g. 21 474 or 21474.83).", fr: "Saisissez un nombre (ex. 21 474 ou 21 474,83)." },
    "fb.ok":                { en: "Correct ✓", fr: "Correct ✓" },

    /* exercise error feedback (by category) */
    "fb.format":            { en: "Format problem — the machine wants plain numbers (≥ 1).", fr: "Problème de format — la machine veut des nombres simples (≥ 1)." },
    "fb.too-small":         { en: "Too small — the register still holds the product. Push the values further.", fr: "Trop petit — le registre contient encore le produit. Poussez les valeurs plus loin." },
    "fb.too-big":           { en: "Too big — at that value the product already wrapped.", fr: "Trop grand — à cette valeur le produit a déjà dépassé." },
    "fb.sign":              { en: "The product wrapped, but the sign bit (31) is not lit — aim for the [2^31 ; 2^32−1] window.", fr: "Le produit a dépassé, mais le bit de signe (31) n'est pas allumé — visez la fenêtre [2^31 ; 2^32−1]." },
    "fb.residual":          { en: "The product wraps, but not to exactly 0 — a residue survives in the register.", fr: "Le produit dépasse, mais pas jusqu'à 0 exactement — un résidu survit dans le registre." },
    "fb.wrong-choice":      { en: "Not that case — reread each option and ask what the wraparound corrupts.", fr: "Pas ce cas — relisez chaque option en vous demandant ce que le dépassement corrompt." },

    /* ---------- learning path ---------- */
    "path.h":               { en: "Ambassador path", fr: "Parcours ambassadeur" },
    "path.p":               { en: "Every act is <b>played</b> — Act 0 and Act 1 are here; the rest runs in a facilitated workshop.", fr: "Chaque acte se <b>joue</b> — les actes 0 et 1 sont ici ; le reste se joue en atelier animé." },
    "path.a0":              { en: "Act 0 · Understand the flaw", fr: "Acte 0 · Comprendre la faille" },
    "path.a0d":             { en: "This page: the incident, the register, the allocation, 5 server-validated challenges.", fr: "Cette page : l'incident, le registre, l'allocation, 5 défis validés par le serveur." },
    "path.a1":              { en: "Act 1 · Alert triage", fr: "Acte 1 · Triage des alertes" },
    "path.a1d":             { en: "Twelve inbound alerts, a dev budget, an SLA: decide, deduplicate, prioritize — then face the platform score.", fr: "Douze alertes entrantes, un budget dev, un SLA : décider, dédupliquer, prioriser — puis confronter la cote plateforme." },
    "path.a2":              { en: "Act 2 · The challenged false positive", fr: "Acte 2 · Le faux positif contesté" },
    "path.a2d":             { en: "Code analysis, line-level proof, writing an FP ticket that holds.", fr: "Analyse de code, preuve ligne à ligne, un ticket FP qui tient." },
    "path.a3":              { en: "Act 3 · Acceptance review", fr: "Acte 3 · Revue d'acceptation" },
    "path.a3d":             { en: "The contract: expiry, compensating control, named owner, review — or an argued refusal.", fr: "Le contrat : expiration, contrôle compensatoire, responsable nommé, revue — ou un refus argumenté." },
    "path.a4":              { en: "Act 4 · Fix sprint", fr: "Acte 4 · Sprint de correction" },
    "path.a4d":             { en: "8 dev-days: place the fixes that matter, set priorities, write the ticket.", fr: "8 j/homme : placer les correctifs qui comptent, prioriser, écrire le ticket." },
    "path.here":            { en: "in progress", fr: "en cours" },
    "path.hereN":           { en: "in progress ({n}/5 challenges)", fr: "en cours ({n}/5 défis)" },
    "path.doneA0":          { en: "completed ✓ — Act 1 ready for you", fr: "terminé ✓ — Acte 1 prêt pour vous" },
    "path.a1done":          { en: "played ✓ — see the debrief", fr: "joué ✓ — voir le débrief" },
    "path.next":            { en: "next iteration", fr: "prochaine itération" },
    "story.bitsCap":        { en: "exact product: <b class='mono'>{exact}</b> → what int32 stores: <b class='mono neg'>{stored}</b> — bit 31 (red) flipped the sign. The lost “?” bit on the left: truncated modulo 2³².", fr: "produit exact : <b class='mono'>{exact}</b> → ce que int32 stocke : <b class='mono neg'>{stored}</b> — le bit 31 (rouge) a basculé le signe. Le bit « ? » perdu à gauche : troncature modulo 2³²." },
    "path.workshop":        { en: "workshop", fr: "atelier" },
    "path.playable":        { en: "playable now", fr: "jouable maintenant" },

    /* ---------- result card ---------- */
    "res.h":                { en: "Your result card", fr: "Votre fiche résultat" },
    "res.p":                { en: "Export it and drop it in the team chat — it drives the collective debrief.", fr: "Exportez-la et déposez-la dans le chat d'équipe — elle sert de support au débrief collectif." },
    "res.copy":             { en: "⧉ Copy as Markdown", fr: "⧉ Copier en Markdown" },
    "res.dl":               { en: "⤓ Download .md", fr: "⤓ Télécharger .md" },
    "res.copied":           { en: "Result card copied ✓", fr: "Fiche résultat copiée ✓" },
    "res.title":            { en: "🏆 Ambassador Sprint — CWE-190 · {name}", fr: "🏆 Ambassador Sprint — CWE-190 · {name}" },
    "res.act0":             { en: "**Act 0 — Understand**: {n}/5 challenges · confidence {conf}/100", fr: "**Acte 0 — Comprendre** : {n}/5 défis · confiance {conf}/100" },
    "res.act1":             { en: "**Act 1 — Triage**: {total}/{max} ({pct}%) · verdicts {v} · top-3 {t} · justifications {j}", fr: "**Acte 1 — Triage** : {total}/{max} ({pct}%) · verdicts {v} · top-3 {t} · justifications {j}" },
    "res.act1none":         { en: "**Act 1 — Triage**: not played yet", fr: "**Acte 1 — Triage** : pas encore joué" },
    "res.act0none":         { en: "**Act 0 — Understand**: {n}/5 challenges", fr: "**Acte 0 — Comprendre** : {n}/5 défis" },
    "res.date":             { en: "_exported {date}_", fr: "_exporté le {date}_" },

    /* ---------- footer ---------- */
    "foot":                 { en: "SafeCode Ambassador training · fictional context, real CVEs correctly described · your answers are validated server-side.", fr: "Formation SafeCode Ambassador · contexte fictionnel, CVE réelles correctement décrites · vos réponses sont validées côté serveur." },

    /* ---------- platform drawer ---------- */
    "plat.h":               { en: "🔓 Platform mode", fr: "🔓 Mode plateforme" },
    "plat.intro":           { en: "What the platform sees — during triage this stays <b>hidden</b> from participants: the score guides, the decision belongs to the ambassador.", fr: "Ce que voit la plateforme — pendant le triage ceci reste <b>caché</b> des participants : la cote guide, la décision appartient à l'ambassadeur." },
    "plat.alerts":          { en: "Backlog alerts: severity · risk /1000 · EPSS", fr: "Alertes du backlog : sévérité · risque /1000 · EPSS" },
    "plat.solutions":       { en: "Act 0 solutions", fr: "Solutions Acte 0" },
    "plat.th.alert":        { en: "Alert", fr: "Alerte" },
    "plat.th.type":         { en: "Type", fr: "Type" },
    "plat.th.sev":          { en: "Severity", fr: "Sévérité" },
    "plat.th.risk":         { en: "Risk", fr: "Risque" },
    "plat.th.epss":         { en: "EPSS", fr: "EPSS" },
    "plat.th.expected":     { en: "Expected", fr: "Attendu" },
    "plat.th.why":          { en: "Why", fr: "Pourquoi" },
    "plat.lock":            { en: "🔒 Lock the platform", fr: "🔒 Verrouiller la plateforme" },
    "plat.unlocked":        { en: "Platform unlocked — severities, risks and solutions are now visible.", fr: "Plateforme déverrouillée — sévérités, risques et solutions sont visibles." },
    "plat.none":            { en: "No answer key loaded — nothing to reveal (practice mode).", fr: "Aucune clé de réponse chargée — rien à révéler (mode practice)." },

    /* ---------- unlock modal ---------- */
    "unlock.h":             { en: "Unlock the platform", fr: "Déverrouiller la plateforme" },
    "unlock.p":             { en: "Facilitator password (served by the backend, configurable via <code>APP_PASS</code>). Severities, risk scores and solutions are only visible here.", fr: "Mot de passe animateur (servi par le backend, configurable via <code>APP_PASS</code>). Sévérités, cotes de risque et solutions ne sont visibles qu'ici." },
    "unlock.ph":            { en: "Facilitator password…", fr: "Mot de passe animateur…" },
    "unlock.go":            { en: "Unlock", fr: "Déverrouiller" },
    "unlock.cancel":        { en: "Cancel", fr: "Annuler" },

    /* ---------- act 1 : triage ---------- */
    "a1.tabBadge":          { en: "Act 1", fr: "Acte 1" },
    "a1.h":                 { en: "Alert triage — the Monday queue", fr: "Triage des alertes — la queue du lundi" },
    "a1.p":                 { en: "Twelve alerts landed on your queue. Budget: <b>12 dev-hours</b>. Decide for each: fix, priority, false positive, acceptance, duplicate, or close — then rank them.", fr: "Douze alertes atterrissent dans votre queue. Budget : <b>12 h/homme</b>. Décidez pour chacune : corriger, prioriser, faux positif, acceptation, doublon, ou clore — puis classez-les." },
    "a1.directive":         { en: "① Give each alert a verdict. ② FP and Accept require a written justification (min. 20 chars) — that's the job. ③ Rank the 12: your top-3 is what you defend at the stand-up.", fr: "① Donnez un verdict à chaque alerte. ② FP et Acceptation exigent une justification écrite (20 car. min) — c'est le métier. ③ Classez les 12 : votre top-3, c'est ce que vous défendez au stand-up." },
    "a1.budget":            { en: "💼 dev budget: {h} h / 12 h", fr: "💼 budget dev : {h} h / 12 h" },
    "a1.v.fix-p1":          { en: "Fix · P1", fr: "Corriger · P1" },
    "a1.v.fix-p2":          { en: "Fix · P2", fr: "Corriger · P2" },
    "a1.v.fix-p3":          { en: "Fix · P3", fr: "Corriger · P3" },
    "a1.v.fp":              { en: "False positive", fr: "Faux positif" },
    "a1.v.accept":          { en: "Accept (time-boxed)", fr: "Accepter (temporisé)" },
    "a1.v.dup":             { en: "Duplicate of…", fr: "Doublon de…" },
    "a1.v.close":           { en: "Close (obsolete)", fr: "Clore (obsolète)" },
    "a1.verdict":           { en: "Your verdict", fr: "Votre verdict" },
    "a1.justif":            { en: "Justification (required for FP and Acceptance — 20 chars min.)", fr: "Justification (obligatoire pour FP et Acceptation — 20 car. min)" },
    "a1.justifPh":          { en: "Cite the constraint the machine cannot see: guard, mask, upstream bound, dead code, compensating control…", fr: "Citez la contrainte que la machine ne voit pas : garde, masque, borne en amont, code mort, contrôle compensatoire…" },
    "a1.rank":              { en: "Priority rank", fr: "Rang de priorité" },
    "a1.up":                { en: "↑", fr: "↑" },
    "a1.down":              { en: "↓", fr: "↓" },
    "a1.top3":              { en: "★ top-3", fr: "★ top-3" },
    "a1.dupOf":             { en: "duplicate of", fr: "doublon de" },
    "a1.submit":            { en: "📨 Submit my triage", fr: "📨 Soumettre mon triage" },
    "a1.submitting":        { en: "Grading…", fr: "Notation…" },
    "a1.incomplete":        { en: "Every alert needs a verdict before submission.", fr: "Chaque alerte exige un verdict avant soumission." },
    "a1.justifMissing":     { en: "Justify your false positives and acceptances (20 chars min.) before submitting.", fr: "Justifiez vos faux positifs et acceptations (20 car. min) avant de soumettre." },
    "a1.practice":          { en: "Practice mode — no answer key on this machine (answers.json), so nothing is graded. Your triage is saved locally.", fr: "Mode practice — aucune clé de réponse sur cette machine (answers.json), donc rien n'est noté. Votre triage est gardé localement." },
    "a1.resH":              { en: "Debrief — your triage vs the platform", fr: "Débrief — votre triage face à la plateforme" },
    "a1.resIntro":          { en: "The score guides, the decision stays yours. Below: the platform's rationale for every alert.", fr: "La cote guide, la décision reste la vôtre. Ci-dessous : le raisonnement plateforme pour chaque alerte." },
    "a1.th.alert":          { en: "Alert", fr: "Alerte" },
    "a1.th.you":            { en: "You", fr: "Vous" },
    "a1.th.expected":       { en: "Platform", fr: "Plateforme" },
    "a1.th.risk":           { en: "Risk /1000", fr: "Risque /1000" },
    "a1.th.why":            { en: "Rationale", fr: "Raisonnement" },
    "a1.match":             { en: "match", fr: "conforme" },
    "a1.miss":              { en: "differs", fr: "différent" },
    "a1.rankH":             { en: "Priority order", fr: "Ordre de priorité" },
    "a1.rankYou":           { en: "Your order", fr: "Votre ordre" },
    "a1.rankPlat":          { en: "Platform order (risk /1000)", fr: "Ordre plateforme (risque /1000)" },
    "a1.top3Match":         { en: "Top-3 overlap: {n}/3", fr: "Top-3 en commun : {n}/3" },
    "a1.totals":            { en: "Verdicts {v}/{vt} · Top-3 {t}/3 · Justifications {j}/{jt} → <b>{total}/{max} ({pct}%)</b>", fr: "Verdicts {v}/{vt} · Top-3 {t}/3 · Justifications {j}/{jt} → <b>{total}/{max} ({pct}%)</b>" },
    "a1.retry":             { en: "↻ Play again (resets this act)", fr: "↻ Rejouer (réinitialise cet acte)" },
    "a1.cost":              { en: "cost {h} h", fr: "coût {h} h" },
    "a1.sast":              { en: "static analysis", fr: "analyse statique" },
    "a1.sca":               { en: "dependency", fr: "dépendance" },

    /* ---------- server messages ---------- */
    "err.server":           { en: "Server error", fr: "Erreur serveur" },
    "err.noSession":        { en: "Unknown session — reload the page", fr: "Session inconnue — rechargez la page" },
    "err.nameShort":        { en: "Name too short", fr: "Nom trop court" },
    "err.unknownExercise":  { en: "Unknown exercise", fr: "Exercice inconnu" },
    "err.triageIncomplete": { en: "Incomplete triage", fr: "Triage incomplet" },
    "err.tooMany":          { en: "Too many attempts — wait a minute", fr: "Trop d'essais — patientez une minute" },
    "err.wrongPass":        { en: "Wrong password", fr: "Mot de passe incorrect" },
    "err.platformLocked":   { en: "Platform locked — facilitator password required", fr: "Plateforme verrouillée — mot de passe animateur requis" },
    "err.unknownRoute":     { en: "Unknown route", fr: "Route inconnue" },
    "err.forbidden":        { en: "Forbidden", fr: "Interdit" },
    "err.notFound":         { en: "Not found", fr: "Introuvable" },
    "practice.on":          { en: "Practice mode — no answer key (answers.json), nothing is graded.", fr: "Mode practice — aucune clé de réponse (answers.json), rien n'est noté." },
    "toast.saved":          { en: "Saved: {name} ✓", fr: "Enregistré : {name} ✓" },
    "toast.nameShort":      { en: "Name too short (2 characters minimum).", fr: "Nom trop court (2 caractères minimum)." },
    "toast.saveFail":       { en: "Could not save", fr: "Enregistrement impossible" },
    "toast.reset":          { en: "Score reset.", fr: "Score réinitialisé." },
    "toast.confirmReset":   { en: "Reset your score and challenges on this browser?", fr: "Réinitialiser votre score et vos défis sur ce navigateur ?" },
    "toast.offline":        { en: "⚠ Server unreachable — check the container (docker compose up).", fr: "⚠ Serveur injoignable — vérifiez le conteneur (docker compose up)." },
    "toast.solved":         { en: "✓ Challenge solved: +{p} confidence!", fr: "✓ Défi résolu : +{p} de confiance !" },
    "toast.scen1":          { en: "Scenario 1 — watch bit 31 turn red (the sign bit) and the corrupted invoice.", fr: "Scénario 1 — regardez le bit 31 passer au rouge (le bit de signe) et la facture corrompue." },
    "toast.scen2":          { en: "Scenario 2 — the same product in a long: no overflow. The right type is the first remedy.", fr: "Scénario 2 — le même produit en long : pas d'overflow. Le bon type est le premier remède." },
    "toast.bounds":         { en: "Bounds: 1 ≤ nmemb ≤ 500 000 and itemsize ≤ 200 000 000.", fr: "Bornes : 1 ≤ nmemb ≤ 500 000 et itemsize ≤ 200 000 000." },
    "toast.storyErr":       { en: "Story display error — try Back or reload.", fr: "Erreur d'affichage du récit — essayez Retour ou rechargez." }
  };

  const LANGS = ["en", "fr"];
  let lang = "en";

  function t(key, params) {
    const entry = STR[key];
    let s = entry ? (entry[lang] || entry.en) : key;
    if (params) Object.keys(params).forEach(k => { s = s.split("{" + k + "}").join(String(params[k])); });
    return s;
  }
  function pick(bilingual) { // {en,fr} → string ; passthrough for plain strings
    if (bilingual && typeof bilingual === "object" && ("en" in bilingual || "fr" in bilingual)) {
      return bilingual[lang] != null ? bilingual[lang] : bilingual.en;
    }
    return bilingual == null ? "" : String(bilingual);
  }
  function setLang(l) {
    lang = LANGS.indexOf(l) >= 0 ? l : "en";
    try { localStorage.setItem("spr_lang", lang); } catch (e) {}
    document.documentElement.lang = lang;
  }
  function initLang() {
    let saved = null;
    try { saved = localStorage.getItem("spr_lang"); } catch (e) {}
    const nav = (typeof navigator !== "undefined" && navigator.language || "en").slice(0, 2);
    setLang(saved || (LANGS.indexOf(nav) >= 0 ? nav : "en"));
  }
  function langIs(l) { return lang === l; }

  root.SPRINT_I18N = { t, pick, setLang, initLang, langIs, LANGS, STR };
  if (typeof module !== "undefined" && module.exports) module.exports = root.SPRINT_I18N;
})(typeof self !== "undefined" ? self : this);
