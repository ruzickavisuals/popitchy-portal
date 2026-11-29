# Popitchy portál: spuštění naostro

Hesla a tajné klíče zadáváš jen ty, přímo v Supabase a na GitHubu. Nikomu je neposílej, ani Claudovi. Jediné, co do aplikace patří, je adresa projektu a **veřejný** klíč.

## Stav k 29. 11. 2026

Hotovo a ověřeno naostro:

- Portál běží na `https://ruzickavisuals.github.io/popitchy-portal/` a je propojený s projektem `popitchy` v Supabase.
- Databáze, pravidla přístupu a historie změn jsou nahrané (`supabase/schema.sql`).
- Vstup třídy kódem je zapnutý, adresa portálu je v Supabase nastavená.
- Nepřihlášený ani anonymní návštěvník nepřečte žádná data a nemůže si přidělit práva (zkoušeno přímo proti databázi).
- Poptávka z veřejného formuláře se uloží do databáze.

## Co zbývá na tobě

1. **První přihlášení.** Na portálu zadej svůj e-mail, přijde ti zpráva od Supabase s odkazem. Klikni na něj v prohlížeči, kde máš portál otevřený. Jsi první správce.
2. **Přihlášení kódem pro aplikaci na ploše iPhonu.** Odkaz z e-mailu otevře Safari, ne aplikaci na ploše. Aby šlo opsat šestimístný kód, nastav v Supabase **Authentication → Emails → SMTP Settings** vlastní odesílání (Google Workspace, postup jako v `docs/EMAILY.md` u The Visuals Studio) a do šablon „Magic link or OTP“ a „Confirm sign up“ přidej `{{ .Token }}`. Bez vlastního SMTP Supabase šablony upravit nedovolí a pošle jen pár e-mailů za hodinu.
3. **Heslo k databázi.** Při zakládání ho vygeneroval Supabase a nikdo ho neviděl. Až ho budeš potřebovat (zálohy), nastav si nové v **Project Settings → Database → Reset database password** a ulož ho do správce hesel.
4. **Denní záloha.** Viz níže.

## 5. Instalace na plochu

- **iPhone:** otevři adresu v Safari → Sdílet → **Přidat na plochu**.
- **Mac:** Safari → Soubor → **Přidat do Docku**. V Chromu ikona instalace v adresním řádku.

## Jak je portál zabezpečený

- **Pravidla jsou v databázi, ne v aplikaci.** Každá tabulka má zapnuté RLS. I kdyby někdo aplikaci obešel a ptal se databáze přímo, dostane jen to, na co má právo.
- **Nepřihlášený návštěvník nepřečte nic.** Smí jen poslat poptávku a zjistit, jestli je večer volný. Obojí jde přes hlídané funkce s kontrolou délky, tvaru e-mailu, pastí na roboty a stropem 30 poptávek za hodinu.
- **Dovnitř jen na pozvání.** Kdo se přihlásí e-mailem bez pozvánky, nevidí nic.
- **Kódy tříd** se ukládají jen jako otisk. Z databáze je nejde vyčíst, hádání je omezené na 8 pokusů za hodinu.
- **Kdo co vidí:** štáb a partneři jen své plesy, bez cen a kontaktů na třídu. Maturanti jen čtou. Honorář vidí každý jen svůj.
- **Co kdo smí změnit**, hlídají triggery: výbor jen zadání večera, štáb jen odevzdání a odškrtnutí úkolu, role mění jen produkce.
- **Stránka sama:** žádný cizí kód, přísná pravidla CSP, veškerý text od lidí se vypisuje jako text, odkazy jen `https://`.

## Zálohy a ochrana proti ztrátě dat

1. **Z aplikace nejde nic smazat.** Nikdo, ani produkce, nemá v databázi právo mazat.
2. **Historie změn.** Každý zápis se ukládá i s původní hodnotou do tabulky `audit`. Z ní jde obnovit cokoli.
3. **Ruční záloha.** Nastavení → Stáhnout zálohu. Ulož soubor mimo počítač.
4. **Automatická denní záloha** celé databáze do soukromého repozitáře `ruzickavisuals/popitchy-zalohy`. Zbývají dva kroky: v Terminálu jednou spusť `gh auth refresh -h github.com -s workflow` (pak tam Claude nahraje soubor `docs/zalohy/zaloha.yml`) a v repozitáři vlož tajný údaj `SUPABASE_DB_URL` (Settings → Secrets and variables → Actions). Bezplatný tarif Supabase vlastní zálohy nedělá, proto tenhle krok nevynechej.
5. **Pozor na uspání projektu.** Bezplatný projekt Supabase se po týdnu bez provozu pozastaví. Denní záloha ho zároveň udržuje vzhůru.

## Co ještě není

- Portál neposílá vlastní e-maily (upozornění na úkol, nabídku). Všechno je vidět v portálu po otevření.
- Soubory se nenahrávají do portálu, odevzdává se odkazem na sdílenou složku.
- Naostro je vyzkoušená poptávka, obsazenost, vstup kódem a zabezpečení. Obrazovky produkce, štábu a třídy jsou vyzkoušené ve zkušebním režimu se stejnými pravidly; naostro je projdi po prvním přihlášení.
