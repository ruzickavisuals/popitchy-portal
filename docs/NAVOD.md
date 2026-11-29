# Popitchy portál: spuštění naostro

Portál je hotový a běží ve zkušebním režimu (data jen v jednom zařízení). Naostro ho přepnou tři věci: projekt v Supabase, dva údaje v `config.js` a zveřejnění na GitHub Pages.

Hesla a tajné klíče zadáváš jen ty, přímo v Supabase a na GitHubu. Nikomu je neposílej, ani Claudovi. Jediné, co do aplikace patří, je adresa projektu a **veřejný** klíč.

## 1. Projekt v Supabase (asi 5 minut)

1. Přihlas se na supabase.com do účtu, kde máš Vyrovnáno.
2. **New project** → název `popitchy`, region **Frankfurt**, heslo k databázi si nech vygenerovat a ulož do správce hesel.
3. Otevři **SQL Editor**, vlož celý soubor `supabase/schema.sql`.
4. Na posledním řádku skriptu změň `tvuj@email.cz` na e-mail, kterým se budeš přihlašovat. Tím se z tebe stane první správce.
5. Klikni **Run**. Má skončit hláškou „Success“. Kdyby skončil chybou, pošli mi její text.

## 2. Přihlašování

V **Authentication → Sign In / Providers**:

1. **Email** nech zapnutý. Zapni „Confirm email“.
2. Zapni **Anonymous sign-ins**. Díky tomu vstoupí třída kódem bez zakládání účtu.
3. V **Authentication → Emails → šablona „Magic Link“** nahraď odkaz kódem: do textu vlož `{{ .Token }}`. Portál se přihlašuje šestimístným kódem, protože odkaz z e-mailu by na iPhonu otevřel Safari místo aplikace na ploše.
4. V **Authentication → Rate Limits** nech výchozí hodnoty.

**E-maily s kódem.** Vestavěná pošta Supabase pošle jen pár e-mailů za hodinu. Pro ostrý provoz nastav v **Authentication → Emails → SMTP Settings** vlastní odesílání přes Google Workspace, stejně jako u The Visuals Studio (postup je v jeho `docs/EMAILY.md`).

## 3. Propojení aplikace

V **Project Settings → API** zkopíruj **Project URL** a **publishable (anon) key** a vlož je do `config.js`:

```js
window.POPITCHY_CONFIG = {
  supabaseUrl: 'https://TVUJPROJEKT.supabase.co',
  supabaseKey: 'sb_publishable_…'
};
```

Klíč `service_role` ani heslo k databázi do aplikace nikdy nepatří.

## 4. Zveřejnění

Stejně jako Vyrovnáno: repozitář na GitHubu pod účtem `ruzickavisuals` a GitHub Pages. Adresa bude `https://ruzickavisuals.github.io/popitchy-portal/`. Tohle za tebe udělám, až řekneš.

Potom v Supabase v **Authentication → URL Configuration** nastav **Site URL** na tuto adresu.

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
4. **Automatická denní záloha** celé databáze: `docs/zalohy/zaloha.yml`. Běží na GitHubu v soukromém repozitáři a potřebuje jeden tajný údaj (adresu databáze), který tam vložíš ty. Bezplatný tarif Supabase vlastní zálohy nedělá, proto tenhle krok nevynechej.
5. **Pozor na uspání projektu.** Bezplatný projekt Supabase se po týdnu bez provozu pozastaví. Denní záloha ho zároveň udržuje vzhůru.

## Co ještě není

- Portál neposílá vlastní e-maily (upozornění na úkol, nabídku). Všechno je vidět v portálu po otevření.
- Soubory se nenahrávají do portálu, odevzdává se odkazem na sdílenou složku.
- Ostrý režim se Supabase jsem nemohl vyzkoušet, dokud projekt neexistuje. Vyzkoušený je zkušební režim se stejnými pravidly.
