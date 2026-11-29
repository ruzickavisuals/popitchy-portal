/* Nastavení portálu. Dokud jsou obě hodnoty prázdné, běží portál ve zkušebním režimu (data jen v tomto zařízení).
   Po založení projektu v Supabase sem patří jeho adresa a veřejný klíč (publishable / anon key).
   Veřejný klíč smí být v kódu: přístup k datům hlídají pravidla v databázi, ne utajení klíče.
   NIKDY sem nedávej klíč service_role ani heslo k databázi. */
window.POPITCHY_CONFIG = {
  supabaseUrl: '',
  supabaseKey: ''
};
