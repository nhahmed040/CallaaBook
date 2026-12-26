/* Texts for restoring, automatic sync and sharing with people */
(function () {
  var add = {
   "en": {
    "rst_copy": "restored",
    "rst_done": "{n} restored",
    "rst_no_safety": "There is no room to keep a copy of the present data, so this cannot be undone. Replace everything anyway?",
    "gone_trash": "\"{n}\" was deleted on your other device. It is in Recently deleted for 30 days.",
    "rst_book_info": "{n} entries",
    "rst_proj_info": "{n} trucks, {m} trips",
    "rst_contacts": "Contacts",
    "rst_debts": "Debts",
    "rst_missing": "{n} that are missing here",
    "about_new_21": "Requests to connect, accepted requests and things shared with you stay under the bell until you clear them, with Accept and Refuse there. The phone can also show them when the app is closed.",
    "about_new_20": "Share with people from your own list, without codes. Restoring brings back single books as copies and no longer replaces everything."
   },
   "om": {
    "rst_copy": "deebi'e",
    "rst_done": "{n} deebi'eera",
    "rst_no_safety": "Daataa ammaa kuusuuf bakki hin jiru; kun duubatti hin deebi'u. Itti fufnaa?",
    "gone_trash": "\"{n}\" meeshaa kee biraa irratti haqameera. Guyyaa 30f Recently deleted keessa jira.",
    "rst_book_info": "galmee {n}",
    "rst_proj_info": "konkolaataa {n}, imala {m}",
    "rst_contacts": "Namoota quunnamtii",
    "rst_debts": "Liqaa",
    "rst_missing": "{n} asitti hin jirre",
    "about_new_21": "Gaaffiin wal qabachuu, gaaffiin fudhatame fi wanti siif qoodame hanga haqxutti 🔔 jala turu, achittis Fudhadhu ykn Didi. Appiin cufamus bilbilli kee agarsiisuu danda’a.",
    "about_new_20": "Namoota tarree kee keessa jiran waliin koodii malee qoodi. Kuusaa irraa kitaaba tokko tokkoon akka garagalchaatti deebisi."
   },
   "am": {
    "rst_copy": "የተመለሰ",
    "rst_done": "{n} ተመልሷል",
    "rst_no_safety": "የአሁኑን መረጃ ለማስቀመጥ ቦታ የለም፤ ይህ ሊመለስ አይችልም። ይቀጥሉ?",
    "gone_trash": "\"{n}\" በሌላው መሣሪያዎ ተሰርዟል። ለ30 ቀን በRecently deleted ውስጥ ነው።",
    "rst_book_info": "{n} መዝገቦች",
    "rst_proj_info": "{n} መኪኖች፣ {m} ጉዞዎች",
    "rst_contacts": "እውቂያዎች",
    "rst_debts": "ዕዳዎች",
    "rst_missing": "{n} እዚህ የሌሉ",
    "about_new_21": "የመገናኘት ጥያቄዎች፣ የተቀበሉ ጥያቄዎችና የተጋሩልዎ ነገሮች እስኪያጸዱ ድረስ በደወሉ 🔔 ስር ይቆያሉ፤ እዚያው መቀበል ወይም አለመቀበል ይችላሉ። መተግበሪያው ሲዘጋም ስልኩ ሊያሳያቸው ይችላል።",
    "about_new_20": "ያለ ኮድ ከዝርዝርዎ ሰዎች ጋር ያጋሩ። ከምትኬ ነጠላ ደብተሮች እንደ ቅጂ ይመለሳሉ።"
   }
  };
  Object.keys(add).forEach(function (l) { var d = window.CB_I18N[l] || (window.CB_I18N[l] = {}); Object.keys(add[l]).forEach(function (k) { d[k] = add[l][k]; }); });
})();
