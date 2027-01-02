/* Texts of the computer (web) version and the forgotten password. */
(function () {
  'use strict';
  var add = {
    en: {
      about_new_27: 'Clearer screens: one style of icons, larger buttons, readable dark mode, and the amount first when you add an entry',
      pin_wait: 'Too many wrong PINs. Wait {t}.', links_too: 'Open invite links stop working too. Send a new one to people who have not joined yet.', links_off: 'Changed. Open invite links stopped working.', invite_days: 'Whoever opens the link can join, for 7 days. Send it only to people you trust.',
      save_full: 'NOT SAVED: the storage of the app is full. Your last changes are only on this screen. Save a backup file now, before you close the app.', save_retry: 'Try again',
      data_damaged: 'Your saved data could not be read. It was kept and nothing was deleted. Save it as a file, or restore a backup in Settings.', damaged_save: 'Save as a file', damaged_drop: 'Is the file saved? Then the unreadable copy can be removed from the app.',
      w_welcome: 'Sign in with the same email and password as on your phone, and your books appear here.',
      forgot_pw: 'Forgot the password, or signed in with Google?', forgot_need: 'Type your email first',
      forgot_ask: 'Send an email to {m} with a link to choose a password? Google accounts can use it too: afterwards both ways work.', forgot_sent: 'Email sent. Open its link, choose a password, then sign in here. Look in Spam too.',
      cf_signout_web: 'Sign out and remove your books from this computer? They stay online and on your phone.',
      w_left: 'NOT saved online yet, and will be LOST if you sign out now:', w_left_sync: 'The last changes (no connection or sync error)', w_left_photos: 'Photos added on this computer: {n}', w_left_biz: 'Contacts and businesses on this computer', w_left_ask: 'Sign out anyway and lose this?',
      w_other_tab: 'CallaaBook is open in another tab', w_other_text: 'Only one tab can be used at a time, so that nothing is overwritten.', w_use_here: 'Use it here',
      w_new_version: 'New version ready', w_reload: 'Reload', w_keys: 'On a computer: N = new entry, I = cash in, O = cash out, / = search, Enter = save, Esc = close.',
      time: 'Time', hour: 'Hour', minute: 'Minute', ok_btn: 'OK', tp_0: 'morning', tp_1: 'afternoon', tp_2: 'evening', tp_3: 'night', clock: 'Clock', clock_sub: 'Only how the time of an entry is shown', clock_phone: 'Like the phone', clock_eth: 'Ethiopian time', about_new_25: 'Category list with starter categories and your own, date and time on top of every entry, and no “More” button',
      privacy_policy: 'Privacy policy', privacy_sub: 'What is stored, and who can see it', about_new_26: "A new calculator sign.", about_new_24: 'Swipe a pop-up down to close it', about_new_23: 'Delete your online data or your account yourself (Settings), and a privacy policy',
      about_new_16: 'Computer version: the same books in a browser, with the same login'
    },
    om: {
      about_new_27: 'Fuula ifa ta\'e: mallattoolee gosa tokkoo, furtuu gurguddaa, haala dukkanaa dubbifamuu danda\'u, akkasumas yeroo galmee dabaltu hammi maallaqaa dura',
      pin_wait: 'PIN dogoggoraa baay\'ee. {t} eegi.', links_too: 'Geessituun afeerraa banaan jirus hojii dhaaba. Namoota hanga ammaa hin makamneef kan haaraa ergi.', links_off: 'Jijjiirameera. Geessituun afeerraa banaan ture hojii dhaabeera.', invite_days: 'Namni geessituu kana banu guyyoota 7f makamuu danda\'a. Nama amantu qofaaf ergi.',
      save_full: 'HIN KUUFAMNE: iddoon kuusaa appii guuteera. Jijjiiramni kee dhumaa fuula kana irra qofa jira. Osoo appii hin cufin faayila kuusaa amma olkaa\'i.', save_retry: 'Irra deebi\'i yaali',
      data_damaged: 'Ragaan kee kuufame dubbifamuu hin dandeenye. Ni eegame, homtuu hin haqamne. Akka faayilaatti olkaa\'i, yookaan Qindaa\'ina keessatti kuusaa deebisi.', damaged_save: 'Akka faayilaatti olkaa\'i', damaged_drop: 'Faayilli kuufameeraa? Erga kuufamee booda koppiin hin dubbifamne appii keessaa haqamuu danda\'a.',
      w_welcome: 'Imeelii fi jecha iccitii bilbila kee irratti fayyadamtuun seeni, kitaabonni kee asitti mul\'atu.',
      forgot_pw: 'Jecha iccitii dagattee, ykn Google\'n seentee?', forgot_need: 'Dura imeelii kee barreessi',
      forgot_ask: 'Gara {m} liinkii jecha iccitii filachuu imeeliin erguu? Kan Google\'n seenanis itti fayyadamuu danda\'u: sana booda karaan lamaanuu ni hojjeta.', forgot_sent: 'Imeeliin ergameera. Liinkii isaa bani, jecha iccitii filadhu, achiin booda asitti seeni. Spam keessas ilaali.',
      cf_signout_web: 'Baatee kitaabota kee kompiitara kana irraa haqnaa? Online fi bilbila kee irratti ni hafu.',
      w_left: 'Ammayyuu online HIN KUUFAMNE, amma yoo baate NI BADA:', w_left_sync: 'Jijjiirama dhumaa (interneetiin hin jiru ykn dogoggora)', w_left_photos: 'Suuraawwan kompiitara kanatti dabalaman: {n}', w_left_biz: 'Quunnamtootaa fi daldalawwan kompiitara kanaa', w_left_ask: 'Ta\'us baatee kana dhabdaa?',
      w_other_tab: 'CallaaBook taabii biraatti banaadha', w_other_text: 'Wanti tokkollee akka hin badneef yeroo tokkotti taabii tokko qofatu hojjeta.', w_use_here: 'Asitti fayyadami',
      w_new_version: 'Gosti haaraan qophaa\'eera', w_reload: 'Haaromsi', w_keys: 'Kompiitara irratti: N = galmee haaraa, I = galii, O = baasii, / = barbaadi, Enter = kuusi, Esc = cufi.',
      time: 'Sa\'aatii', hour: 'Sa\'aatii', minute: 'Daqiiqaa', ok_btn: 'Tole', tp_0: 'ganama', tp_1: 'waaree booda', tp_2: 'galgala', tp_3: 'halkan', clock: 'Sa\'aatii', clock_sub: 'Akkaataa sa\'aatiin galmee itti mul\'atu qofa', clock_phone: 'Akka bilbilaa', clock_eth: 'Sa\'aatii Itoophiyaa', about_new_25: 'Tarree ramaddii kan jalqabaa fi kan keetii, guyyaa fi sa\'aatii gubbaa irratti, qabduun “Dabalata” hafeera',
      privacy_policy: 'Imaammata dhuunfaa', privacy_sub: 'Maaltu kuufama, eenyutu arguu danda\'a', about_new_26: "Mallattoo herregduu haaraa.", about_new_24: 'Foddaa xiqqaa cufuuf gadi harkisi', about_new_23: 'Daataa online ykn herrega kee ofuma keetiin haqi (Qindaa\'ina), akkasumas imaammata dhuunfaa',
      about_new_16: 'Gosa kompiitaraa: kitaabota wal fakkaatan biraawzara keessatti, seensa tokkoon'
    },
    am: {
      about_new_27: 'ይበልጥ ግልጽ ገጾች፦ አንድ ዓይነት ምልክቶች፣ ትላልቅ ቁልፎች፣ የሚነበብ ጨለማ ገጽታ፣ እና መዝገብ ሲጨምሩ መጠኑ መጀመሪያ',
      pin_wait: 'በጣም ብዙ የተሳሳተ ፒን። {t} ይጠብቁ።', links_too: 'ክፍት የግብዣ ሊንኮችም መሥራት ያቆማሉ። ገና ላልተቀላቀሉ ሰዎች አዲስ ይላኩ።', links_off: 'ተቀይሯል። ክፍት የግብዣ ሊንኮች መሥራት አቁመዋል።', invite_days: 'ሊንኩን የሚከፍት ሰው ለ7 ቀናት መቀላቀል ይችላል። ለሚያምኗቸው ሰዎች ብቻ ይላኩ።',
      save_full: 'አልተቀመጠም፦ የመተግበሪያው ማከማቻ ሞልቷል። የመጨረሻ ለውጦችዎ በዚህ ማያ ገጽ ላይ ብቻ ናቸው። መተግበሪያውን ከመዝጋትዎ በፊት አሁን የምትኬ ፋይል ያስቀምጡ።', save_retry: 'እንደገና ሞክር',
      data_damaged: 'የተቀመጠው መረጃዎ ሊነበብ አልቻለም። ተጠብቋል፣ ምንም አልተሰረዘም። እንደ ፋይል ያስቀምጡት ወይም በቅንብሮች ውስጥ ምትኬ ይመልሱ።', damaged_save: 'እንደ ፋይል አስቀምጥ', damaged_drop: 'ፋይሉ ተቀምጧል? ከሆነ የማይነበበው ቅጂ ከመተግበሪያው ሊወገድ ይችላል።',
      w_welcome: 'በስልክዎ በሚጠቀሙበት ኢሜይልና የይለፍ ቃል ይግቡ፤ ደብተሮችዎ እዚህ ይታያሉ።',
      forgot_pw: 'የይለፍ ቃል ረሱ ወይስ በGoogle ነው የገቡት?', forgot_need: 'መጀመሪያ ኢሜይልዎን ይጻፉ',
      forgot_ask: 'የይለፍ ቃል ለመምረጥ የሚያስችል ሊንክ ወደ {m} ይላክ? በGoogle የገቡም መጠቀም ይችላሉ፤ ከዚያ በኋላ ሁለቱም መንገዶች ይሠራሉ።', forgot_sent: 'ኢሜይል ተልኳል። ሊንኩን ከፍተው የይለፍ ቃል ይምረጡ፣ ከዚያ እዚህ ይግቡ። Spam ውስጥም ይመልከቱ።',
      cf_signout_web: 'ወጥተው ደብተሮችዎ ከዚህ ኮምፒውተር ይሰረዙ? በኦንላይንና በስልክዎ ላይ ይቆያሉ።',
      w_left: 'ገና በኦንላይን ያልተቀመጡ፤ አሁን ከወጡ ይጠፋሉ፦', w_left_sync: 'የመጨረሻ ለውጦች (ግንኙነት የለም ወይም ስህተት)', w_left_photos: 'በዚህ ኮምፒውተር የተጨመሩ ፎቶዎች፦ {n}', w_left_biz: 'በዚህ ኮምፒውተር ያሉ እውቂያዎችና ንግዶች', w_left_ask: 'ቢሆንም ወጥተው ይህን ይጡ?',
      w_other_tab: 'CallaaBook በሌላ ትር ተከፍቷል', w_other_text: 'ምንም እንዳይጠፋ በአንድ ጊዜ አንድ ትር ብቻ ይሠራል።', w_use_here: 'እዚህ ተጠቀም',
      w_new_version: 'አዲስ ስሪት ዝግጁ ነው', w_reload: 'እንደገና ጫን', w_keys: 'በኮምፒውተር ላይ፦ N = አዲስ መዝገብ፣ I = ገቢ፣ O = ወጪ፣ / = ፈልግ፣ Enter = አስቀምጥ፣ Esc = ዝጋ።',
      time: 'ሰዓት', hour: 'ሰዓት', minute: 'ደቂቃ', ok_btn: 'እሺ', tp_0: 'ጠዋት', tp_1: 'ከሰዓት', tp_2: 'ማታ', tp_3: 'ሌሊት', clock: 'ሰዓት', clock_sub: 'የመዝገብ ሰዓት እንዴት እንደሚታይ ብቻ', clock_phone: 'እንደ ስልኩ', clock_eth: 'የኢትዮጵያ ሰዓት', about_new_25: 'የመነሻና የራስዎ ምድቦች ዝርዝር፣ ቀንና ሰዓት በመዝገቡ ላይኛው ክፍል፣ “ተጨማሪ” ቁልፍ ቀርቷል',
      privacy_policy: 'የግላዊነት ፖሊሲ', privacy_sub: 'ምን እንደሚቀመጥና ማን ማየት እንደሚችል', about_new_26: "አዲስ የማስሊያ ምልክት።", about_new_24: 'ብቅ ባይ መስኮትን ለመዝጋት ወደ ታች ያንሸራትቱ', about_new_23: 'የኦንላይን መረጃዎን ወይም መለያዎን በራስዎ ይሰርዙ (ቅንብሮች)፣ እና የግላዊነት ፖሊሲ',
      about_new_16: 'የኮምፒውተር ስሪት፦ ተመሳሳይ ደብተሮች በአሳሽ ውስጥ፣ በተመሳሳይ መግቢያ'
    }
  };
  Object.keys(add).forEach(function (l) { var d = window.CB_I18N[l] || (window.CB_I18N[l] = {}); Object.keys(add[l]).forEach(function (k) { d[k] = add[l][k]; }); });
})();
