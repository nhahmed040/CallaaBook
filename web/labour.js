/* The Labour tab: sites, daily attendance, advances and paying wages (texts are merged into window.CB_I18N).
   The counting is in lablogic.js.  CBLabour(h) -> { render, back, home, open(payment id), paymentOf(entry id) } */
(function (root) {
  'use strict';
  var T = {
    en: { fm_share: 'Supervisor', fm_mark: 'Mark attendance', fm_by: 'Marked by {n}, {t}', fm_given: 'Projects given to you', fm_of: 'From {n}', fm_lock: 'You can change today and the 2 days before. Older days are closed.', fm_owner: 'Set by {n}', fm_closed: 'This project is closed.', fm_wait: 'Waiting for the internet: {n}', fm_leave: 'Leave this project', fm_leave_q: 'Leave “{n}”? You can no longer mark its workers.', fm_gone: '“{n}” is no longer shared with you', fm_joined: 'You can now mark the workers of “{n}”', fm_wage_sw: 'May see the daily wages', fm_note: '{b} changed {w} on {d}. Wages up to that day are already paid: {s}', fm_nowage: '{n} workers have no wage yet', fm_rules: 'The new online rules are not published yet. Publish them in Firebase first, then share the project.', fm_invite: 'The supervisor needs CallaaBook 3.16 or newer. He marks who came, but sees no cash books, and no wages unless you allow it. Whoever has the link can join until you cancel it.', fm_remove_q: 'Remove {n} from “{s}”? What he marked stays.', about_new_fm: 'Supervisors: each one marks the attendance of his own project on his phone',
      labour: 'Labour', lb_back: 'Back', lb_present: 'Present today', lb_due: 'Wages to pay', lb_workers: 'Workers', lb_sheet: 'Sheet', lb_sites: 'Projects', lb_add_site: 'Add project', lb_empty: 'No projects yet', lb_empty2: 'Add a project, then its workers. Mark who came each day, and pay the wages into your cash book.', lb_site: 'Project', lb_site_name: 'Name of the project', lb_edit_site: 'Edit project', lb_book: 'Cash book', lb_new_book: 'New book with this name', lb_no_book: 'Don’t add to a book', lb_closed: 'Closed projects', lb_close: 'Close this project', lb_reopen: 'Open this project again', lb_close_due: 'Wages of {a} are not paid yet in this project. Close it anyway?',
      lb_n_present: '{n} present', lb_n_absent: '{n} absent', lb_n_open: '{n} not marked', lb_n_workers: '{n} workers', lb_all: 'All present', lb_all_note: 'Marks everyone who is not marked yet', lb_full: 'Full day', lb_half: 'Half day', lb_absent: 'Absent', lb_ot: 'Overtime', lb_ot_h: 'Overtime hours', lb_no_ot: 'No overtime', lb_hours: 'hours', lb_days: 'Days', lb_also: 'Also {n} day on {s}', lb_too_much: '{w} has more than one full day on this date', lb_no_crew: 'No workers in this project yet', lb_future: 'You cannot mark a day that has not come yet',
      lb_add_worker: 'Add worker', lb_edit_worker: 'Edit worker', lb_job: 'Job', lb_wage: 'Wage for a day', lb_otr: 'Overtime for an hour', lb_otr_ph: '{a} (day ÷ 8)', lb_from: 'New wage from', lb_from_note: 'Earlier days keep the old wage.', lb_works_at: 'Works on', lb_exists: 'There is already a worker named {n}. Add another one?', lb_left: 'Left work', lb_leave: 'Mark as left', lb_return: 'Works again', lb_del_q: 'Delete {n}?', lb_no_wage: 'No wage yet',
      lb_pay: 'Pay wages', lb_advance: 'Advance', lb_give_adv: 'Give an advance', lb_to_get: 'To get', lb_he_owes: 'Advance not worked off', lb_up_to: 'Wages up to', lb_paid_on: 'Paid on', lb_off: '{a} advance from {s} taken off', lb_off_other: 'advances from other projects taken off', lb_nobody: 'Nobody has wages to get up to this day.', lb_none_left: '{n} workers have nothing to get: their advance is higher.', lb_own_book: 'The book of each project', lb_total: 'Total', lb_more: '{a} more than he has to get. It counts as an advance.', lb_pay_btn: 'Pay {a}', lb_pick_one: 'Choose at least one worker', lb_paid_toast: 'Paid: {a}', lb_adv_toast: 'Advance: {a}', lb_book_gone: 'Choose a book',
      lb_payments: 'Advances and payments', lb_del_pay: 'Delete this payment? Its entry in the cash book is deleted too.', lb_from_labour: 'This entry comes from the Labour tab. Change it there.', lb_earned: 'Earned', lb_before: 'Before', lb_paid: 'Paid', lb_left_to_pay: 'Left', lb_attendance: 'Attendance', lb_worker: 'Worker', lb_all_sites: 'All projects', lb_range: 'At most 92 days at once', lb_sheet_t: 'Attendance and wages', lb_ot_short: 'OT', lb_no_days: 'No days in this month', lb_cat: 'Labour', lb_wages_note: 'Wages up to {d}', about_new_lab: 'Labour: attendance for each project, advances and wages paid into your cash book. Reports are now at the top right', tp: 'Type of project', tp_con: 'Construction', tp_farm: 'Farm', tp_shop: 'Shop', tp_hotel: 'Hotel, café', tp_fact: 'Factory, workshop', tp_tran: 'Transport', tp_other: 'Other', pd: 'Payday', pd_1: 'Every day', pd_3: 'Every 3 days', pd_7: 'Every week', pd_15: 'Every 15 days', pd_0: 'Every month', pd_x: 'Other number of days', pd_days: 'Days', pd_n: 'Every {n} days', pd_first: 'First day of counting', pd_same: 'Same as the project', pd_today: 'Payday today', pd_late1: 'Payday 1 day late', pd_late: 'Payday {n} days late', pd_tomorrow: 'Payday tomorrow', pd_next: 'Next payday: {d}', pd_period: '{p}: {a} – {b}', pd_nt: 'Payday: {s}', pd_nt_on: 'Remind me on paydays', pd_nt_note: 'At 9:00 in the morning on this phone.', pd_bad: 'Type the number of days, 1 to 366', lb_paid_photo: 'For the signed sheet or the bank slip', about_new_pay: 'Labour: type of project, paydays with reminders, and photos of payments', jobs_con: 'Mason|Carpenter|Steel fixer|Plasterer|Painter|Electrician|Plumber|Helper', jobs_farm: 'Farm worker|Herder|Tractor driver|Harvester|Irrigation worker|Helper', jobs_shop: 'Salesperson|Cashier|Storekeeper|Loader', jobs_hotel: 'Cook|Waiter|Cashier|Receptionist|Dishwasher', jobs_fact: 'Machine operator|Welder|Mechanic|Tailor|Packer|Helper', jobs_tran: 'Driver|Assistant|Loader|Mechanic', jobs_other: 'Worker|Helper', jobs_all: 'Supervisor|Guard|Cleaner', wd: 'Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday' },
    om: { fm_share: 'To\'ataa', fm_mark: 'Argamuu mallatteessuu', fm_by: '{n} mallatteesse, {t}', fm_given: 'Pirojektoota siif kennaman', fm_of: 'Kan {n}', fm_lock: 'Har\'aa fi guyyoota 2 darban jijjiiruu dandeessa. Guyyoonni durii cufaadha.', fm_owner: '{n} kaa\'e', fm_closed: 'Pirojektiin kun cufaadha.', fm_wait: 'Intarneetii eegaa jira: {n}', fm_leave: 'Pirojektii kana keessaa ba\'i', fm_leave_q: '“{n}” keessaa baataa? Kana booda hojjattoota isaa mallatteessuu hin dandeessu.', fm_gone: '“{n}” kana booda siif hin qoodamne', fm_joined: 'Amma hojjattoota “{n}” mallatteessuu dandeessa', fm_wage_sw: 'Mindaa guyyaa arguu danda\'a', fm_note: '{b} guyyaa {d} kan {w} jijjiire. Mindaan hanga guyyaa sanaa kaffalameera: {s}', fm_nowage: 'Hojjattoonni {n} ammaaf mindaa hin qaban', fm_rules: 'Seerri online haaraan ammaaf hin maxxanfamne. Dura Firebase keessatti maxxansi, sana booda pirojektii qoodi.', fm_invite: 'To\'ataan CallaaBook 3.16 ykn isa haaraa qabaachuu qaba. Eenyu akka dhufe mallatteessa, kitaaba callaa garuu hin argu; mindaas yoo ati hayyamte malee hin argu. Hanga ati haqxutti namni geessituu qabu makamuu danda\'a.', fm_remove_q: '{n} “{s}” keessaa haqxaa? Kan inni mallatteesse ni hafa.', about_new_fm: 'To\'ataa: tokkoon tokkoon isaa argamuu pirojektii isaa bilbila isaatiin mallatteessa',
      labour: 'Hojjattoota', lb_back: 'Duubatti', lb_present: 'Har\'a argaman', lb_due: 'Mindaa kaffalamu', lb_workers: 'Hojjattoota', lb_sheet: 'Gabatee', lb_sites: 'Pirojektoota', lb_add_site: 'Pirojektii dabali', lb_empty: 'Ammaaf pirojektiin hin jiru', lb_empty2: 'Pirojektii dabali, sana booda hojjattoota isaa. Guyyaa guyyaan eenyu akka dhufe mallatteessi, mindaas kitaaba callaa keessatti kaffali.', lb_site: 'Pirojektii', lb_site_name: 'Maqaa pirojektii', lb_edit_site: 'Pirojektii gulaali', lb_book: 'Kitaaba callaa', lb_new_book: 'Kitaaba haaraa maqaa kanaan', lb_no_book: 'Kitaabatti hin dabalin', lb_closed: 'Pirojektoota cufaman', lb_close: 'Pirojektii kana cufi', lb_reopen: 'Pirojektii kana deebisii bani', lb_close_due: 'Mindaan {a} pirojektii kana keessatti hin kaffalamne. Haa cufamuu?',
      lb_n_present: '{n} argaman', lb_n_absent: '{n} hafan', lb_n_open: '{n} hin mallattoofne', lb_n_workers: 'Hojjattoota {n}', lb_all: 'Hundi argaman', lb_all_note: 'Kan hin mallattoofne hunda mallatteessa', lb_full: 'Guyyaa guutuu', lb_half: 'Walakkaa guyyaa', lb_absent: 'Hafe', lb_ot: 'Sa\'aatii dabalataa', lb_ot_h: 'Sa\'aatii dabalataa', lb_no_ot: 'Dabalata malee', lb_hours: 'sa\'aatii', lb_days: 'Guyyaa', lb_also: '{s} irrattis guyyaa {n}', lb_too_much: '{w} guyyaa kana guyyaa guutuu tokko ol qaba', lb_no_crew: 'Pirojektiin kun ammaaf hojjataa hin qabu', lb_future: 'Guyyaa hin geenye mallatteessuun hin danda\'amu',
      lb_add_worker: 'Hojjataa dabali', lb_edit_worker: 'Hojjataa gulaali', lb_job: 'Gosa hojii', lb_wage: 'Mindaa guyyaa', lb_otr: 'Sa\'aatii dabalataa tokkoof', lb_otr_ph: '{a} (guyyaa ÷ 8)', lb_from: 'Mindaan haaraan kan jalqabu', lb_from_note: 'Guyyoonni duraa mindaa durii qabatu.', lb_works_at: 'Pirojektii itti hojjatu', lb_exists: 'Hojjataan maqaan isaa {n} jedhu jira. Kan biraa haa dabalamuu?', lb_left: 'Hojii dhiise', lb_leave: 'Hojii dhiiseera', lb_return: 'Ammas hojjata', lb_del_q: '{n} haa haqamuu?', lb_no_wage: 'Mindaan hin galmoofne',
      lb_pay: 'Mindaa kaffali', lb_advance: 'Dursa', lb_give_adv: 'Kaffaltii dursaa kenni', lb_to_get: 'Kan argatu', lb_he_owes: 'Dursa hin hojjatamne', lb_up_to: 'Mindaa hanga', lb_paid_on: 'Guyyaa kaffaltii', lb_off: 'Dursa {a} kan {s} hir\'ateera', lb_off_other: 'dursi pirojektii biraa hir\'ifamee', lb_nobody: 'Hanga guyyaa kanaatti kan mindaa argatu hin jiru.', lb_none_left: 'Hojjattoonni {n} waan argatan hin qaban: dursi isaanii caala.', lb_own_book: 'Kitaaba pirojektii tokkoon tokkoo', lb_total: 'Waliigala', lb_more: 'Kan argatu caalaa {a} dabalata. Akka dursaatti lakkaa\'ama.', lb_pay_btn: '{a} kaffali', lb_pick_one: 'Yoo xiqqaate hojjataa tokko filadhu', lb_paid_toast: 'Kaffalame: {a}', lb_adv_toast: 'Dursa: {a}', lb_book_gone: 'Kitaaba filadhu',
      lb_payments: 'Dursa fi kaffaltiiwwan', lb_del_pay: 'Kaffaltiin kun haa haqamuu? Galmeen isaa kitaaba callaa keessaas ni haqama.', lb_from_labour: 'Galmeen kun kutaa Hojjattootaa irraa dhufe. Achitti jijjiiri.', lb_earned: 'Hojjate', lb_before: 'Duraan', lb_paid: 'Kaffalame', lb_left_to_pay: 'Hafe', lb_attendance: 'Argamuu', lb_worker: 'Hojjataa', lb_all_sites: 'Pirojektoota hunda', lb_range: 'Yeroo tokkotti guyyaa 92 qofa', lb_sheet_t: 'Argamuu fi mindaa', lb_ot_short: 'S.D', lb_no_days: 'Ji\'a kana keessa guyyaan hin jiru', lb_cat: 'Humna namaa', lb_wages_note: 'Mindaa hanga {d}', about_new_lab: 'Hojjattoota: argamuu pirojektii hundaa, dursa fi mindaa kitaaba callaa keessatti. Gabaasni amma gubbaa mirgaatti argama', tp: 'Gosa pirojektii', tp_con: 'Ijaarsa', tp_farm: 'Qonna', tp_shop: 'Suuqii', tp_hotel: 'Hoteela, kaafee', tp_fact: 'Warshaa', tp_tran: 'Geejjiba', tp_other: 'Kan biraa', pd: 'Guyyaa mindaa', pd_1: 'Guyyaa guyyaan', pd_3: 'Guyyaa 3 keessatti', pd_7: 'Torban torbaniin', pd_15: 'Guyyaa 15 keessatti', pd_0: 'Ji\'a ji\'aan', pd_x: 'Lakkoofsa guyyaa biraa', pd_days: 'Guyyoota', pd_n: 'Guyyaa {n} keessatti', pd_first: 'Guyyaa lakkoofsi jalqabu', pd_same: 'Akkuma pirojektii', pd_today: 'Har\'a guyyaa mindaa', pd_late1: 'Mindaan guyyaa 1 darbe', pd_late: 'Mindaan guyyaa {n} darbe', pd_tomorrow: 'Boru guyyaa mindaa', pd_next: 'Guyyaa mindaa itti aanu: {d}', pd_period: '{p}: {a} – {b}', pd_nt: 'Guyyaa mindaa: {s}', pd_nt_on: 'Guyyaa mindaa na yaadachiisi', pd_nt_note: 'Bilbila kana irratti ganama sa\'aatii 3:00.', pd_bad: 'Lakkoofsa guyyootaa barreessi, 1 hanga 366', lb_paid_photo: 'Waraqaa mallattaa\'e ykn nagahee baankii', about_new_pay: 'Hojjattoota: gosa pirojektii, guyyaa mindaa yaadachiisa waliin, fi suuraa kaffaltii', jobs_con: 'Ijaaraa|Ogeessa mukaa|Ogeessa sibiilaa|Maragaa|Dibduu|Elektirishaanii|Ogeessa bishaanii|Gargaaraa', jobs_farm: 'Hojjataa qonnaa|Tiksee|Konkolaachisaa tiraaktaraa|Haamtuu|Hojjataa jallisii|Gargaaraa', jobs_shop: 'Gurgurtuu|Kaashiyara|Eegduu kuusaa|Fe\'aa', jobs_hotel: 'Bilcheessaa|Keessummeessaa|Kaashiyara|Simattuu|Dhiqxuu meeshaa', jobs_fact: 'Hojjataa maashinii|Ogeessa weeldii|Makaanikii|Hodhaa|Saamsituu|Gargaaraa', jobs_tran: 'Konkolaachisaa|Gargaaraa|Fe\'aa|Makaanikii', jobs_other: 'Hojjataa|Gargaaraa', jobs_all: 'To\'ataa|Eegduu|Qulqulleessituu', wd: 'Dilbata|Wiixata|Kibxata|Roobii|Kamisa|Jimaata|Sanbata' },
    am: { fm_share: 'ተቆጣጣሪ', fm_mark: 'መገኘት ምልክት ማድረግ', fm_by: '{n} ምልክት አድርጓል፣ {t}', fm_given: 'ለእርስዎ የተሰጡ ፕሮጀክቶች', fm_of: 'ከ{n}', fm_lock: 'ዛሬንና ያለፉትን 2 ቀናት መቀየር ይችላሉ። የቆዩ ቀናት ተዘግተዋል።', fm_owner: 'በ{n} የተሞላ', fm_closed: 'ይህ ፕሮጀክት ተዘግቷል።', fm_wait: 'ኢንተርኔት በመጠበቅ ላይ፦ {n}', fm_leave: 'ከዚህ ፕሮጀክት ውጣ', fm_leave_q: 'ከ“{n}” ይወጣሉ? ከዚያ በኋላ ሠራተኞቹን ምልክት ማድረግ አይችሉም።', fm_gone: '“{n}” ከእንግዲህ ለእርስዎ አይጋራም', fm_joined: 'አሁን የ“{n}”ን ሠራተኞች ምልክት ማድረግ ይችላሉ', fm_wage_sw: 'የቀን ደመወዝ ማየት ይችላል', fm_note: '{b} የ{w}ን {d} ቀይሯል። እስከዚያ ቀን ያለው ደመወዝ ተከፍሏል፦ {s}', fm_nowage: '{n} ሠራተኞች ገና ደመወዝ አልተሞላላቸውም', fm_rules: 'አዲሶቹ የኦንላይን ደንቦች ገና አልታተሙም። መጀመሪያ በFirebase ያትሟቸው፣ ከዚያ ፕሮጀክቱን ያጋሩ።', fm_invite: 'ተቆጣጣሪው CallaaBook 3.16 ወይም ከዚያ በላይ ያስፈልገዋል። ማን እንደመጣ ምልክት ያደርጋል፤ የገንዘብ ደብተሮችን አያይም፣ ደመወዝንም ካልፈቀዱለት አያይም። እስኪሰርዙት ድረስ ሊንኩ ያለው ሰው መቀላቀል ይችላል።', fm_remove_q: '{n} ከ“{s}” ይወገድ? ምልክት ያደረገው ይቆያል።', about_new_fm: 'ተቆጣጣሪዎች፦ እያንዳንዱ የራሱን ፕሮጀክት መገኘት በስልኩ ምልክት ያደርጋል',
      labour: 'ሠራተኞች', lb_back: 'ተመለስ', lb_present: 'ዛሬ የተገኙ', lb_due: 'የሚከፈል ደመወዝ', lb_workers: 'ሠራተኞች', lb_sheet: 'ሰንጠረዥ', lb_sites: 'ፕሮጀክቶች', lb_add_site: 'ፕሮጀክት ጨምር', lb_empty: 'እስካሁን ፕሮጀክት የለም', lb_empty2: 'ፕሮጀክት ይጨምሩ፣ ከዚያ ሠራተኞቹን። በየቀኑ ማን እንደመጣ ምልክት ያድርጉ፣ ደመወዙንም በገንዘብ ደብተርዎ ይክፈሉ።', lb_site: 'ፕሮጀክት', lb_site_name: 'የፕሮጀክቱ ስም', lb_edit_site: 'ፕሮጀክት አስተካክል', lb_book: 'የገንዘብ ደብተር', lb_new_book: 'በዚህ ስም አዲስ ደብተር', lb_no_book: 'ወደ ደብተር አትጨምር', lb_closed: 'የተዘጉ ፕሮጀክቶች', lb_close: 'ይህን ፕሮጀክት ዝጋ', lb_reopen: 'ይህን ፕሮጀክት እንደገና ክፈት', lb_close_due: 'በዚህ ፕሮጀክት {a} ደመወዝ አልተከፈለም። ይዘጋ?',
      lb_n_present: '{n} ተገኝተዋል', lb_n_absent: '{n} ቀርተዋል', lb_n_open: '{n} ምልክት የላቸውም', lb_n_workers: '{n} ሠራተኞች', lb_all: 'ሁሉም ተገኝተዋል', lb_all_note: 'ገና ምልክት የሌላቸውን ሁሉ ምልክት ያደርጋል', lb_full: 'ሙሉ ቀን', lb_half: 'ግማሽ ቀን', lb_absent: 'ቀርቷል', lb_ot: 'ትርፍ ሰዓት', lb_ot_h: 'ትርፍ ሰዓቶች', lb_no_ot: 'ትርፍ ሰዓት የለም', lb_hours: 'ሰዓት', lb_days: 'ቀናት', lb_also: 'በ{s}ም {n} ቀን', lb_too_much: '{w} በዚህ ቀን ከአንድ ሙሉ ቀን በላይ አለው', lb_no_crew: 'በዚህ ፕሮጀክት እስካሁን ሠራተኛ የለም', lb_future: 'ገና ያልደረሰ ቀን ላይ ምልክት ማድረግ አይቻልም',
      lb_add_worker: 'ሠራተኛ ጨምር', lb_edit_worker: 'ሠራተኛ አስተካክል', lb_job: 'የሥራ ዓይነት', lb_wage: 'የቀን ደመወዝ', lb_otr: 'ለአንድ ትርፍ ሰዓት', lb_otr_ph: '{a} (ቀን ÷ 8)', lb_from: 'አዲሱ ደመወዝ የሚጀምረው', lb_from_note: 'ያለፉት ቀናት የድሮውን ደመወዝ ይይዛሉ።', lb_works_at: 'የሚሠራበት', lb_exists: '{n} የሚባል ሠራተኛ አለ። ሌላ ይጨመር?', lb_left: 'ሥራ የለቀቁ', lb_leave: 'ሥራ ለቋል', lb_return: 'እንደገና ይሠራል', lb_del_q: '{n} ይሰረዝ?', lb_no_wage: 'ደመወዝ አልተሞላም',
      lb_pay: 'ደመወዝ ክፈል', lb_advance: 'ቅድሚያ', lb_give_adv: 'ቅድሚያ ክፍያ ስጥ', lb_to_get: 'የሚያገኘው', lb_he_owes: 'ገና ያልተሠራበት ቅድሚያ', lb_up_to: 'ደመወዝ እስከ', lb_paid_on: 'የተከፈለበት', lb_off: 'የ{s} ቅድሚያ {a} ተቀንሷል', lb_off_other: 'የሌሎች ፕሮጀክቶች ቅድሚያ ተቀንሶ', lb_nobody: 'እስከዚህ ቀን ደመወዝ የሚያገኝ የለም።', lb_none_left: '{n} ሠራተኞች የሚያገኙት የለም፦ ቅድሚያቸው ይበልጣል።', lb_own_book: 'የእያንዳንዱ ፕሮጀክት ደብተር', lb_total: 'ድምር', lb_more: 'ከሚያገኘው በ{a} ይበልጣል። እንደ ቅድሚያ ይቆጠራል።', lb_pay_btn: '{a} ክፈል', lb_pick_one: 'ቢያንስ አንድ ሠራተኛ ይምረጡ', lb_paid_toast: 'ተከፍሏል፦ {a}', lb_adv_toast: 'ቅድሚያ፦ {a}', lb_book_gone: 'ደብተር ይምረጡ',
      lb_payments: 'ቅድሚያዎች እና ክፍያዎች', lb_del_pay: 'ይህ ክፍያ ይሰረዝ? በገንዘብ ደብተር ያለው መዝገብም ይሰረዛል።', lb_from_labour: 'ይህ መዝገብ ከሠራተኞች ክፍል የመጣ ነው። እዚያ ይቀይሩት።', lb_earned: 'የሠራው', lb_before: 'ከዚህ በፊት', lb_paid: 'የተከፈለ', lb_left_to_pay: 'ቀሪ', lb_attendance: 'መገኘት', lb_worker: 'ሠራተኛ', lb_all_sites: 'ሁሉም ፕሮጀክቶች', lb_range: 'በአንድ ጊዜ ቢበዛ 92 ቀን', lb_sheet_t: 'መገኘት እና ደመወዝ', lb_ot_short: 'ት.ሰ', lb_no_days: 'በዚህ ወር ቀን የለም', lb_cat: 'የጉልበት ሥራ', lb_wages_note: 'ደመወዝ እስከ {d}', about_new_lab: 'ሠራተኞች፦ የየፕሮጀክቱ መገኘት፣ ቅድሚያ እና በደብተርዎ የሚከፈል ደመወዝ። ሪፖርቶች አሁን ከላይ በቀኝ ናቸው', tp: 'የፕሮጀክት ዓይነት', tp_con: 'ግንባታ', tp_farm: 'እርሻ', tp_shop: 'ሱቅ', tp_hotel: 'ሆቴል፣ ካፌ', tp_fact: 'ፋብሪካ፣ ወርክሾፕ', tp_tran: 'ትራንስፖርት', tp_other: 'ሌላ', pd: 'የደመወዝ ቀን', pd_1: 'በየቀኑ', pd_3: 'በየ3 ቀኑ', pd_7: 'በየሳምንቱ', pd_15: 'በየ15 ቀኑ', pd_0: 'በየወሩ', pd_x: 'ሌላ የቀናት ብዛት', pd_days: 'ቀናት', pd_n: 'በየ{n} ቀኑ', pd_first: 'ቆጠራው የሚጀምርበት ቀን', pd_same: 'እንደ ፕሮጀክቱ', pd_today: 'ዛሬ የደመወዝ ቀን ነው', pd_late1: 'ደመወዝ 1 ቀን ዘግይቷል', pd_late: 'ደመወዝ {n} ቀን ዘግይቷል', pd_tomorrow: 'ነገ የደመወዝ ቀን ነው', pd_next: 'ቀጣይ የደመወዝ ቀን፦ {d}', pd_period: '{p}፦ {a} – {b}', pd_nt: 'የደመወዝ ቀን፦ {s}', pd_nt_on: 'በደመወዝ ቀን አስታውሰኝ', pd_nt_note: 'በዚህ ስልክ ከጠዋቱ 3:00 ሰዓት።', pd_bad: 'የቀናቱን ብዛት ይጻፉ፣ ከ1 እስከ 366', lb_paid_photo: 'ለተፈረመ ሰነድ ወይም ለባንክ ደረሰኝ', about_new_pay: 'ሠራተኞች፦ የፕሮጀክት ዓይነት፣ የደመወዝ ቀን ከማስታወሻ ጋር፣ እና የክፍያ ፎቶ', jobs_con: 'ግንበኛ|አናጺ|ብረት ሠራተኛ|ለሳኝ|ቀለም ቀቢ|ኤሌክትሪሻን|ቧንቧ ሠራተኛ|ረዳት', jobs_farm: 'የእርሻ ሠራተኛ|እረኛ|የትራክተር ሹፌር|አጫጅ|የመስኖ ሠራተኛ|ረዳት', jobs_shop: 'ሻጭ|ገንዘብ ተቀባይ|ዕቃ ግምጃ ቤት|ጫኝ', jobs_hotel: 'ምግብ አብሳይ|አስተናጋጅ|ገንዘብ ተቀባይ|እንግዳ ተቀባይ|ዕቃ አጣቢ', jobs_fact: 'ማሽን ኦፕሬተር|በያጅ|መካኒክ|ልብስ ሰፊ|አሻጊ|ረዳት', jobs_tran: 'ሹፌር|ረዳት|ጫኝ|መካኒክ', jobs_other: 'ሠራተኛ|ረዳት', jobs_all: 'ተቆጣጣሪ|ጥበቃ|ጽዳት', wd: 'እሑድ|ሰኞ|ማክሰኞ|ረቡዕ|ሐሙስ|ዓርብ|ቅዳሜ' }
  };
  Object.keys(T).forEach(function (l) { var d = root.CB_I18N[l] || (root.CB_I18N[l] = {}); Object.keys(T[l]).forEach(function (k) { d[k] = T[l][k]; }); });

  root.CBLabour = function (h) {
    var B = root.CBLab, X = root.CBSites, L = h.L, el = h.el, t = h.t, btn = h.btn, money = h.money, box = h.box;
    var ui = { page: 'home', site: '', worker: '', from: '', date: '', month: '', closed: false, q: '', given: '' };
    function F() { return h.sites() || { got: function () { return {}; }, by: function () { return null; }, notes: function () { return []; }, shared: function () { return 0; } }; }      // foremen: nothing before the online part has started
    function lab() { return h.state().labour; }
    function rec(id) { var r = lab().r[id]; return r && !r.x ? r : null; }
    function today() { return L.todayStr(); }
    function done() { h.save(); h.renderAll(); }
    function weekday(d) { return t('wd').split('|')[new Date(d + 'T00:00:00Z').getUTCDay()]; }
    function clone(x) { return JSON.parse(JSON.stringify(x)); }
    function go(page, a) { ui.page = page; Object.keys(a || {}).forEach(function (k) { ui[k] = a[k]; }); render(); window.scrollTo(0, 0); }
    function nn(n) { return String(n === 0.5 ? '½' : n); }
    function press(node, fn) { node.tabIndex = 0; node.setAttribute('role', 'button'); node.addEventListener('click', fn); node.addEventListener('keydown', function (e) { if (e.key === 'Enter') fn(); }); return node; }
    function item(ico, cls, title, lines, amount, amtCls, small) {
      var li = el('li', 'item'), m = el('div', 'meta'), r = el('div', 'amtcol');
      li.appendChild(el('span', 'ico ' + cls, ico)); m.appendChild(el('div', 'title', title)); lines.filter(Boolean).forEach(function (x) { m.appendChild(typeof x === 'string' ? el('div', 'detail', x) : x); }); li.appendChild(m);
      if (amount) { r.appendChild(el('span', 'amt ' + (amtCls || ''), amount)); if (small) r.appendChild(el('small', 'runbal', small)); li.appendChild(r); }
      return li;
    }
    function head(title, sub, menu) {
      var d = el('div', 'dphead lbhead'), m = el('div', 'lbtitle'), b = btn('←', 'icon', back); b.setAttribute('aria-label', t('lb_back')); d.appendChild(b);
      m.appendChild(el('strong', null, title)); if (sub) m.appendChild(el('small', 'muted', sub)); d.appendChild(m);
      if (menu) { var k = btn('⋮', 'icon', menu); k.setAttribute('aria-label', title); d.appendChild(k); }
      box.appendChild(d);
    }
    function acts(list) { var r = el('div', 'row dpacts2 lbacts'); list.filter(Boolean).forEach(function (a) { var b = a[3] ? el('a', 'btnlike') : btn('', a[4] || '', a[2]); if (a[3]) b.href = a[3]; b.appendChild(el('span', null, a[0])); b.appendChild(el('span', null, a[1])); r.appendChild(b); }); box.appendChild(r); }
    function bigCard(label, value, sub, minus) { var c = el('div', 'card balance' + (minus ? ' iowe' : '')); c.appendChild(el('span', 'label', label)); var v = el('span', 'value'); h.setVal(v, value); c.appendChild(v); (sub || []).forEach(function (x) { c.appendChild(el('span', 'dpsub', x)); }); box.appendChild(c); }
    function siteName(id) { var s = rec(id); return s ? s.n : '–'; }
    function bookOf(site) { var s = rec(site); return s && s.b ? h.bookByRef(s.b) : null; }
    function paymentOf(entry) { for (var id in lab().r) { var r = lab().r[id]; if (r.k === 'p' && !r.x && r.e === entry) return id; } return ''; }
    function cashOf(p) { var n = 0; Object.keys(p.w).forEach(function (w) { n += p.w[w][0]; }); return B.r2(n); }

    var ICON = { con: '🏗️', farm: '🌾', shop: '🏪', hotel: '🍽️', fact: '🏭', tran: '🚚', other: '📁' };
    function typeOf(s) { return s && ICON[s.t] ? s.t : 'con'; }
    /* jobs to choose from: the ones already used first, then those of the types of these projects */
    function jobList(types) {
      var seen = {}, out = B.workers(lab()).map(function (x) { return x.r.j; }); types.concat('all').forEach(function (k) { out = out.concat(t('jobs_' + k).split('|')); });
      return out.filter(function (x) { var k = x.toLowerCase(); if (!k || seen[k]) return false; seen[k] = 1; return true; }).slice(0, 18);
    }
    function pdName(p) { return [0, 1, 3, 7, 15].indexOf(p.n) >= 0 ? t('pd_' + p.n) : t('pd_n', { n: p.n }); }
    function status(id) { return B.payStatus(lab(), id, today(), h.cal()); }
    function pdText(st) { return st.due ? (st.late > 1 ? t('pd_late', { n: st.late }) : st.late === 1 ? t('pd_late1') : t('pd_today')) + ': ' + money(st.due) : st.next === L.addDaysStr(today(), 1) ? t('pd_tomorrow') : t('pd_next', { d: h.fmtDate(st.next) }); }
    /* choose a payday.  same = a worker may keep the one of his project */
    function pdField(m, v, same, dirty) {
      var std = v && [0, 1, 3, 7, 15].indexOf(v.n) >= 0, opt = [1, 3, 7, 15, 0].map(function (n) { return [String(n), t('pd_' + n)]; }).concat([['x', t('pd_x')]]), sel, two = el('div', 'lbtwo'), n = number(v && !std ? v.n : '', ''), from = v ? v.s : today();
      if (same) opt.unshift(['', t('pd_same')]); sel = select(opt, v ? std ? String(v.n) : 'x' : same ? '' : '7'); field(m, t('pd'), sel); n.step = '1'; n.min = '1'; n.max = '366'; n.inputMode = 'numeric';
      var nf = field(two, t('pd_days'), n), b = btn(h.fmtDate(from), 'whenbtn', function () { h.pickDate(t('pd_first'), from, function (x) { from = x; b.textContent = h.fmtDate(x); dirty(); }); }); field(two, t('pd_first'), b); m.appendChild(two);
      function look() { two.hidden = !sel.value; nf.hidden = sel.value !== 'x'; two.classList.toggle('one', sel.value !== 'x'); } sel.addEventListener('change', function () { look(); if (sel.value === 'x') n.focus(); }); look();
      return function () { if (!sel.value) return null; var k = sel.value === 'x' ? Math.floor(+n.value) : +sel.value; if (sel.value === 'x' && !(k >= 1 && k <= 366)) { n.focus(); return false; } return { n: k, s: from }; };      // false = not complete
    }
    var PC = null; function piece() { return PC || (PC = root.CBPiece({ h: h, B: B, form: form, field: field, text: text, number: number, select: select, item: item, press: press, typeOf: typeOf, done: done })); }
    var TX = null; function tax() { return TX || (TX = root.CBTax({ h: h, B: B, field: field, select: select, today: today, siteName: siteName })); }
    /* how he is paid, in words */
    function payText(w, date) { var q = B.rateOn(w, date); return q.k === 'm' ? t('pk_per_m', { a: money(q.a) }) : q.k === 'p' ? t('pk') + ': ' + t('pk_p') : q.k === 'x' ? t('pk_none') : q.r ? money(q.r) : t('lb_no_wage'); }
    function person(id) { var w = rec(id); return { name: w ? w.n : '', w: id }; }

    /* ---------- screens ---------- */
    function render() {
      if (!box) return;
      if (ui.page === 'site' && !rec(ui.site)) ui.page = 'home'; if (ui.page === 'worker' && !rec(ui.worker)) ui.page = ui.from === 'workers' ? 'workers' : rec(ui.site) ? 'site' : 'home'; if (ui.page === 'given' && !F().got()[ui.given]) ui.page = 'home';
      box.textContent = '';
      ({ home: home, site: site, given: given, worker: worker, workers: workers })[ui.page]();
    }
    function back() {
      if (shutMenu) { shutMenu(); return true; }
      if (ui.page === 'home') return false;
      go(ui.page === 'worker' ? (ui.from === 'workers' ? 'workers' : 'site') : 'home'); return true;
    }
    function home() {
      var S = B.sites(lab()), open = S.filter(function (s) { return !s.r.c; }), shut = S.filter(function (s) { return s.r.c; }), D = B.dues(lab(), today(), '', ''), due = {}, all = 0, come = {};
      D.rows.forEach(function (r) { due[r.s] = B.r2((due[r.s] || 0) + r.due); all += r.due; });
      if (h.foreign()) { var f = el('div', 'bkbanner'); f.appendChild(el('p', null, t('d_foreign'))); f.appendChild(btn(t('d_claim'), '', h.claim)); box.appendChild(f); }
      F().notes().forEach(function (n, i) {
        var b = el('div', 'bkbanner lbnote'), w = rec(n.w); b.appendChild(el('p', null, '⚠ ' + t('fm_note', { b: n.b || t('fm_share'), w: w ? w.n : '–', d: h.fmtDate(n.d), s: siteName(n.s) })));
        b.appendChild(btn(t('ok_btn'), '', function () { F().clearNote(i); render(); })); box.appendChild(b);
      });
      var G = F().got(), gk = Object.keys(G).filter(function (k) { return !G[k].gone; }).sort(function (a, b) { return G[a].n.localeCompare(G[b].n); });
      if (gk.length) {
        box.appendChild(el('h3', 'lbh', t('fm_given'))); var gl = el('ul', 'list');
        gk.forEach(function (k) { var g = G[k], c = X.crewGiven(g), m = X.marksGiven(g, today()), n = 0, o = 0; c.forEach(function (w) { if (!m[w.id]) o++; else if (m[w.id][0] || m[w.id][1]) n++; }); gl.appendChild(press(item(ICON[typeOf(g)], '', g.n, [g.by ? t('fm_of', { n: g.by }) : '', g.closed ? t('fm_closed') : c.length ? t('lb_n_present', { n: n }) + (o ? ' · ' + t('lb_n_open', { n: o }) : '') : t('lb_no_crew')]), function () { go('given', { given: k, date: today() }); })); });
        box.appendChild(gl); if (!S.length) { box.appendChild(btn('+ ' + t('lb_add_site'), 'block lbadd', function () { siteForm(''); })); return; } box.appendChild(el('h3', 'lbh', t('lb_sites')));
      }
      var nw = B.workers(lab()).filter(function (w) { return !w.r.z && B.noWage(w.r, today()); });
      var pj = piece().waiting(); if (pj.length) box.appendChild(btn('⚠ ' + t('pc_wait_n', { n: pj.length }), 'block lbnowage', function () { var x = pj[0]; go('site', { site: x.r.s, date: x.r.d }); piece().open(x.r.s, x.r.d, x.id); }));
      if (nw.length) box.appendChild(btn('⚠ ' + t('fm_nowage', { n: nw.length }), 'block lbnowage', function () { if (nw.length === 1) { go('worker', { worker: nw[0].id, from: 'workers', month: '' }); workerForm(nw[0].id, {}); } else go('workers'); }));
      if (!S.length) {
        var e = el('div', 'lbempty'); e.appendChild(el('div', 'bigico', '👷')); e.appendChild(el('h3', null, t('lb_empty'))); e.appendChild(el('p', 'muted', t('lb_empty2'))); e.appendChild(btn('+ ' + t('lb_add_site'), 'primary block', function () { siteForm(''); })); box.appendChild(e); return;
      }
      function row(s) {
        var m = B.marks(lab(), s.id, today()), crew = B.crew(lab(), s.id, today()), n = 0, o = 0;
        crew.forEach(function (w) { if (!m[w.id] && B.rateOn(w.r, today()).k !== 'm') o++; else if (!m[w.id] || m[w.id][0] || m[w.id][1]) { n++; come[w.id] = 1; } });
        var bk = bookOf(s.id), st = status(s.id), pt = el('div', 'detail' + (st.due ? st.late ? ' late' : ' paytoday' : ''), '📅 ' + pdText(st));
        return press(item(ICON[typeOf(s.r)], '', s.r.n, [crew.length ? t('lb_n_present', { n: n }) + (o ? ' · ' + t('lb_n_open', { n: o }) : '') : t('lb_no_crew'), byText(s.id, today()), s.r.c && !st.due ? '' : pt, bk ? '📒 ' + bk.name : ''], due[s.id] ? money(due[s.id]) : '', 'out', t('lb_due')), function () { go('site', { site: s.id, date: today() }); });
      }
      var list = el('ul', 'list'); open.forEach(function (s) { list.appendChild(row(s)); });
      var sum = el('div', 'summary lbsum'); [[t('lb_present'), String(Object.keys(come).length), 'in'], [t('lb_due'), money(B.r2(all)), 'out']].forEach(function (x) { var c = el('div', 'card ' + x[2]); c.appendChild(el('span', 'label', x[0])); var v = el('span', 'value'); h.setVal(v, x[1]); c.appendChild(v); sum.appendChild(c); });
      box.appendChild(sum);
      acts([['👷', t('lb_workers'), function () { go('workers'); }], ['💵', t('lb_advance'), function () { advForm('', ''); }], ['📤', t('lb_sheet'), function () { sheetForm('', ''); }]]);
      box.appendChild(list); box.appendChild(btn('+ ' + t('lb_add_site'), 'block lbadd', function () { siteForm(''); }));
      if (shut.length) { var d = el('details', 'panel'), su = el('summary', null, t('lb_closed') + ' (' + shut.length + ')'), ul = el('ul', 'list'); d.open = ui.closed; d.addEventListener('toggle', function () { ui.closed = d.open; }); d.appendChild(su); shut.forEach(function (s) { ul.appendChild(row(s)); }); d.appendChild(ul); box.appendChild(d); }
      if (h.remind) { var rp = el('div', 'panel'), rl = el('label', 'check'), rc = el('input'); rc.type = 'checkbox'; rc.checked = h.remind.on(); rc.addEventListener('change', function () { h.remind.set(rc.checked); }); rl.appendChild(rc); rl.appendChild(el('span', null, t('pd_nt_on'))); rp.appendChild(rl); rp.appendChild(el('p', 'muted small', h.remind.ok() ? t('pd_nt_note') : t('nt_blocked'))); box.appendChild(rp); }
    }

    function byText(id, date) { var b = F().by(id, date); return b ? '👤 ' + t('fm_by', { n: b.n || t('fm_share'), t: h.fmtTime(b.t) }) : ''; }
    function dayNav(p, last) {
      var nav = el('div', 'monthnav');
      function move(n) { var d = L.addDaysStr(ui.date, n); if (d > today()) return; ui.date = d; render(); }
      var pv = btn('‹', 'icon', function () { move(-1); }), nx = btn('›', 'icon', function () { move(1); }); nx.disabled = ui.date >= today(); pv.setAttribute('aria-label', '‹'); nx.setAttribute('aria-label', '›');
      var db = btn('', 'lbdate', function () { h.pickDate(t('date'), ui.date, function (v) { if (v > today()) { h.toast(t('lb_future')); return; } ui.date = last && v < last ? last : v; render(); }); }); if (last && ui.date <= last) pv.disabled = true;
      db.appendChild(el('b', null, h.fmtDate(ui.date))); db.appendChild(el('small', null, weekday(ui.date))); nav.appendChild(pv); nav.appendChild(db); nav.appendChild(nx); var top = el('div', 'lbtop'); top.appendChild(nav); p.appendChild(top); return top;
    }
    /* one button beside the date; its list: [[icon, text, run], ...] */
    var shutMenu = null;
    function addMenu(top, items) {
      items = items.filter(Boolean); if (!items.length) return; var w = el('div', 'lbplus'), b = btn('+ ' + t('pc_plus'), 'primary', function () { if (shutMenu) { shutMenu(); return; } open(); }); b.setAttribute('aria-haspopup', 'menu'); b.setAttribute('aria-expanded', 'false'); w.appendChild(b); top.appendChild(w);
      function open() {
        var m = el('div', 'lbmenu'); m.setAttribute('role', 'menu'); items.forEach(function (x) { var i = btn('', '', function () { shutMenu(); x[2](); }); i.setAttribute('role', 'menuitem'); i.appendChild(el('span', 'ico', x[0])); i.appendChild(el('span', null, x[1])); m.appendChild(i); }); w.appendChild(m); b.setAttribute('aria-expanded', 'true');
        function out(e) { if (!w.contains(e.target)) shutMenu(); } document.addEventListener('click', out, true);
        shutMenu = function () { document.removeEventListener('click', out, true); if (m.parentNode) m.parentNode.removeChild(m); b.setAttribute('aria-expanded', 'false'); shutMenu = null; };
      }
    }
    /* who came, in words; gives the number not marked */
    function counts(p, crew, m) {
      var yes = 0, no = 0, open = 0; crew.forEach(function (w) { var x = m[w.id]; if (!x && !w.auto) open++; else if (!x || x[0] || x[1]) yes++; else no++; });
      p.appendChild(el('p', 'lbcount', [t('lb_n_present', { n: yes }), no ? t('lb_n_absent', { n: no }) : '', open ? t('lb_n_open', { n: open }) : ''].filter(Boolean).join(' · '))); return open;
    }
    /* a site that somebody else gave me: only its days */
    function given() {
      var id = ui.given, g = F().got()[id], first = L.addDaysStr(today(), -20); if (!ui.date || ui.date > today() || ui.date < first) ui.date = today();
      var crew = X.crewGiven(g), m = X.marksGiven(g, ui.date), can = X.canMark(g, ui.date, today()), n = X.dayNo(ui.date), wait = Object.keys(g.q).length + Object.keys(g.nw).length;
      head(g.n, g.by ? t('fm_of', { n: g.by }) : '', function () { h.actionSheet(g.n, [{ label: t('fm_leave'), danger: true, run: async function () { if (await window.CBAsk.ask(t('fm_leave_q', { n: g.n }), { yes: 'leave', danger: true })) F().leave(id); } }]); });
      var p = el('div', 'panel lbday'), top = dayNav(p, first);
      if (!crew.length) p.appendChild(el('p', 'muted', t('lb_no_crew'))); else {
        var open = counts(p, crew, m); if (!can) p.appendChild(el('p', 'dnote lblock', '🔒 ' + t(g.closed ? 'fm_closed' : 'fm_lock')));
        if (open && can) p.appendChild(btn('✓ ' + t('lb_all'), 'block lball', function () { crew.forEach(function (w) { if (!m[w.id]) X.setMark(g, ui.date, w.id, [1, 0]); }); F().marked(); render(); }));
        crew.forEach(function (w) {
          var own = X.ownerSet(g, n, w.id), q = g.wages && g.wages[w.id], lines = [el('div', 'detail', [w.j, q ? money(q) : ''].filter(Boolean).join(' · '))]; if (own) lines.push(el('div', 'detail', '🔒 ' + t('fm_owner', { n: g.by || '–' })));
          p.appendChild(row4(w.n, lines, w.ph && function () { h.call(w.ph, w.n); }, m[w.id], !can || own, function (v) { X.setMark(g, ui.date, w.id, v); F().marked(); render(); }));
        });
      }
      var work = piece().givenDay(p, id, g, ui.date, can, X, function () { F().marked(); render(); });
      if (wait) p.appendChild(el('p', 'dnote', '⏳ ' + t('fm_wait', { n: wait })));
      if (!g.closed && !crew.length) p.appendChild(btn('+ ' + t('lb_add_worker'), 'primary block', function () { newForGiven(id); })); else addMenu(top, [!g.closed && ['👷', t('lb_worker'), function () { newForGiven(id); }], work && ['📦', t('pc_work'), work]]); box.appendChild(p);
    }
    function newForGiven(id) {
      form(t('lb_add_worker'), '', function (m, sv, dirty) {
        var n = text('', 60, t('d_name')), ph = text('', 30, t('phone') + ' (' + t('optional') + ')', 'tel'), j = text('', 40, t('lb_job') + ' (' + t('optional') + ')'), c = el('div', 'chips'); m.appendChild(n); m.appendChild(ph); m.appendChild(j);
        jobList([typeOf(F().got()[id])]).forEach(function (x) { c.appendChild(btn(x, '', function () { j.value = x; dirty(); })); }); m.appendChild(c); setTimeout(function () { n.focus(); }, 60);
        return async function () { var g = F().got()[id], v = n.value.trim(), k = L.personKey(v); if (!v) { n.focus(); return t('required'); } if (!g) return null; if (X.crewGiven(g).some(function (w) { return L.personKey(w.n) === k; }) && !await window.CBAsk.ask(t('lb_exists', { n: v }), { yes: 'add' })) return undefined; X.addWorker(g, { n: v, ph: ph.value, j: j.value }); F().marked(); render(); return null; };
      });
    }

    function site() {
      var id = ui.site, s = rec(id); if (!ui.date || ui.date > today()) ui.date = today();
      var D = B.dues(lab(), today(), id, ''), due = 0; D.rows.forEach(function (r) { due += r.due; });
      head(s.n, s.c ? t('lb_closed') : '', function () { siteMenu(id); });
      var st = status(id); bigCard(t('lb_due'), money(B.r2(due)), ['📅 ' + pdText(st)]); box.lastChild.classList.add('slim'); var fn = F().shared(id);
      acts([['💰', t('lb_pay'), function () { payForm(id, ''); }, '', 'lbpay'], ['💵', t('lb_advance'), function () { advForm(id, ''); }], ['📤', t('lb_sheet'), function () { sheetForm(id, ''); }], ['👥', t('fm_share') + (fn ? ' (' + fn + ')' : ''), function () { h.sites() ? h.sites().share(id) : h.toast(t('need_signin')); }]]);
      var crew = B.crew(lab(), id, ui.date), m = B.marks(lab(), id, ui.date), p = el('div', 'panel lbday'); crew.forEach(function (w) { w.auto = B.rateOn(w.r, ui.date).k === 'm'; });      // paid by month: no mark = worked
      var top = dayNav(p, '');
      if (!crew.length) p.appendChild(el('p', 'muted', t('lb_no_crew')));
      else {
        var open = counts(p, crew, m), bt = byText(id, ui.date); if (bt) p.appendChild(el('p', 'dnote lbby', bt));
        if (open) { var ab = btn('✓ ' + t('lb_all'), 'block lball', function () { crew.forEach(function (w) { if (m[w.id] || w.auto) return; var e = B.elsewhere(lab(), w.id, ui.date, id).n; if (e < 1) B.mark(lab(), id, ui.date, w.id, [e ? 0.5 : 1, 0]); }); done(); }); ab.title = t('lb_all_note'); p.appendChild(ab); }
        crew.forEach(function (w) { p.appendChild(markRow(id, w, m[w.id])); });
      }
      if (crew.length) piece().day(p, id, ui.date);
      if (!crew.length) p.appendChild(btn('+ ' + t('lb_add_worker'), 'primary block', function () { addWorker(id); }));
      else addMenu(top, [['👷', t('lb_worker'), function () { addWorker(id); }], ['📦', t('pc_work'), function () { piece().open(id, ui.date); }], ['👥', t('pc_team'), function () { piece().manageTeams(id); }]]);
      box.appendChild(p);
      var ps = B.list(lab(), 'p').filter(function (x) { return x.r.s === id; }); if (ps.length) payList(ps, '');
    }
    function markRow(id, w, x) {
      var date = ui.date, lines = [], e = B.elsewhere(lab(), w.id, date, id);
      lines.push(el('div', 'detail', [w.r.j, payText(w.r, date)].filter(Boolean).join(' · ')));
      var td = tax().daysText(w.id, date, true); if (td) lines.push(el('div', 'detail' + (td.charAt(0) === '⚠' ? ' late' : ''), td));
      if (e.n) lines.push(el('div', 'detail' + (x && x[0] + e.n > 1 ? ' late' : ''), (x && x[0] + e.n > 1 ? '⚠ ' : '') + t('lb_also', { n: nn(e.n), s: e.at.join(', ') })));
      function set(v) { B.mark(lab(), id, date, w.id, v); if (v && v[0] && v[0] + e.n > 1) h.toast(t('lb_too_much', { w: w.r.n })); done(); }
      return row4(w.r.n, lines, function () { go('worker', { worker: w.id, from: 'site', month: '' }); }, x, false, set, w.auto);
    }
    /* a name and the four buttons: full, half, absent, overtime */
    function row4(name, lines, open, x, shut, set, auto) {
      var r = el('div', 'lbrow'), me = el('div', 'meta'), g = el('div', 'lbseg'); me.appendChild(el('div', 'title', name)); lines.slice(0, 1).forEach(function (l) { l.textContent = l.textContent.replace(/\.00(?!\d)/g, ''); me.appendChild(l); }); if (open) press(me, open); r.appendChild(me);
      [[1, '✓', 'lb_full', 'y'], [0.5, '½', 'lb_half', 'f'], [0, '✗', 'lb_absent', 'n']].forEach(function (o) {
        var on = !!x && x[0] === o[0], b = btn(o[1], 'lbm ' + o[3] + (on ? ' on' : auto && !x && o[0] === 1 ? ' auto' : ''), function () { h.buzz(); set(on && !x[1] ? null : [o[0], o[0] ? (x ? x[1] : 0) : 0]); });
        b.disabled = !!shut; b.setAttribute('aria-label', name + ': ' + t(o[2])); b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.title = t(o[2]); g.appendChild(b);
      });
      var ob = btn(x && x[1] ? '+' + x[1] : '⏱', 'lbm o' + (x && x[1] ? ' on' : ''), function () { otForm(name, x, set); }); ob.disabled = !!shut; ob.setAttribute('aria-label', name + ': ' + t('lb_ot')); ob.title = t('lb_ot'); g.appendChild(ob); r.appendChild(g); lines.slice(1).forEach(function (l) { l.classList.add('lbmore'); r.appendChild(l); }); return r;      /* warnings stand under the row, over its whole width */
    }
    function payList(list, worker) {
      var d = el('details', 'panel lbpays'), ul = el('ul', 'list'); d.open = !!ui.pays; d.addEventListener('toggle', function () { ui.pays = d.open; }); d.appendChild(el('summary', null, t('lb_payments') + ' (' + list.length + ')'));
      list.sort(byDay).slice(0, 60).forEach(function (p) { ul.appendChild(payItem(p, worker)); }); d.appendChild(ul); box.appendChild(d);
    }
    function byDay(a, b) { var x = a.r.d + (a.r.t || ''), y = b.r.d + (b.r.t || ''); return x < y ? 1 : x > y ? -1 : b.r.u - a.r.u; }
    function names(p) { var k = Object.keys(p.w).filter(function (w) { return rec(w); }); return k.length === 1 ? rec(k[0]).n : t('lb_n_workers', { n: k.length }); }
    function payItem(p, worker) {
      var r = p.r, c = worker ? r.w[worker][0] : cashOf(r);
      return press(item(r.y === 'adv' ? '💵' : '💰', '', t(r.y === 'adv' ? 'lb_advance' : 'lb_paid'), [[h.fmtDate(r.d), worker ? siteName(r.s) : names(r), r.n].filter(Boolean).join(' · ')], money(c), 'out'), function () { openPay(p.id); });
    }

    function workers() {
      var S = B.sums(lab(), '', today()), W = B.workers(lab()), q = el('input', 'lbq'), ul = el('ul', 'list'); head(t('lb_workers'), t('lb_n_workers', { n: W.filter(function (w) { return !w.r.z; }).length }));
      q.type = 'search'; q.placeholder = t('d_search'); q.setAttribute('aria-label', t('d_search')); q.value = ui.q; q.addEventListener('input', function () { ui.q = q.value; draw(); }); if (W.length > 5) box.appendChild(q); else ui.q = '';
      function draw() {
        ul.textContent = ''; var f = ui.q.trim().toLowerCase();
        W.slice().sort(function (a, b) { return (a.r.z || 0) - (b.r.z || 0); }).forEach(function (w) {
          if (f && (w.r.n + ' ' + w.r.ph + ' ' + w.r.j).toLowerCase().indexOf(f) < 0) return; var left = B.total(S[w.id], 'left');
          ul.appendChild(press(item(w.r.n.charAt(0).toUpperCase(), '', w.r.n, [[w.r.j, w.r.z ? t('lb_left') : w.r.s.filter(rec).map(siteName).join(', '), !w.r.z ? (B.noWage(w.r, today()) ? '⚠ ' : '') + payText(w.r, today()) : ''].filter(Boolean).join(' · ')], left ? money(Math.abs(left)) : '', left < 0 ? 'in' : 'out', t(left < 0 ? 'lb_he_owes' : 'lb_to_get')), function () { go('worker', { worker: w.id, from: 'workers', month: '' }); }));
        });
        if (!ul.children.length) ul.appendChild(el('li', 'muted', t('d_none_here')));
      }
      draw(); box.appendChild(ul); box.appendChild(btn('+ ' + t('lb_add_worker'), 'block', function () { addWorker(''); }));
    }

    function withDate(li, d) { li.querySelector('.meta').appendChild(el('div', 'detail', h.fmtDate(d) + ' · ' + weekday(d))); return li; }
    /* first and last day of a month of the calendar in use */
    function monthRange(key) { var cal = h.cal(), d = today(); function first(x) { while (cal.monthKey(L.addDaysStr(x, -1)) === cal.monthKey(x)) x = L.addDaysStr(x, -1); return x; } d = first(d); while (cal.monthKey(d) > key) d = first(L.addDaysStr(d, -1)); while (cal.monthKey(d) < key) { var n = L.addDaysStr(d, 1); while (cal.monthKey(n) === cal.monthKey(d)) n = L.addDaysStr(n, 1); d = n; } var e = d; while (cal.monthKey(L.addDaysStr(e, 1)) === key) e = L.addDaysStr(e, 1); return [d, e]; }
    function worker() {
      var id = ui.worker, w = rec(id), S = B.sums(lab(), '', today())[id] || {}, left = B.total(S, 'left'), q = B.rateOn(w, today()), num = w.ph.replace(/[^+0-9]/g, ''), cal = h.cal();
      head(w.n, [w.j, w.ph].filter(Boolean).join(' · '), function () { workerMenu(id); });
      var by = Object.keys(S).filter(function (s) { return S[s].left; });
      bigCard(t(left < 0 ? 'lb_he_owes' : 'lb_to_get'), money(Math.abs(left)), [by.length > 1 ? by.map(function (s) { return siteName(s) + ': ' + money(S[s].left); }).join(' · ') : '', q.k ? payText(w, today()) : q.r ? t('lb_wage') + ': ' + money(q.r) : t('lb_no_wage'), w.pd ? '📅 ' + pdName(w.pd) : '', tax().daysText(id, today(), false)].filter(Boolean), left < 0);
      acts([left > 0 && ['💰', t('lb_pay'), function () { payForm('', id); }, '', 'lbpay'], ['💵', t('lb_advance'), function () { advForm('', id); }], num && ['📞', t('call'), null, 'tel:' + num], ['🏦', t('bk_bank') + (h.bank.of(person(id)).length ? '' : ' +'), function () { h.bank.manage(person(id)); }], ['✏️', t('d_edit'), function () { workerForm(id, {}); }], ['📤', t('lb_sheet'), function () { sheetForm('', id); }]]);
      if (!ui.month) ui.month = cal.monthKey(today());
      var p = el('div', 'panel'), nav = el('div', 'monthnav'), ul = el('ul', 'list lbdays'), rows = [], days = 0, ot = 0, earned = 0;
      [['‹', -1], null, ['›', 1]].forEach(function (x) { nav.appendChild(x ? btn(x[0], 'icon', function () { ui.month = cal.shiftMonth(ui.month, x[1]); render(); }) : el('strong', null, cal.monthLabel(ui.month, h.state().settings.lang))); }); p.appendChild(nav);
      var mr = monthRange(ui.month); B.ledger(lab(), id, mr[0], mr[1]).forEach(function (r) { if (r.t === 'day') { days += r.m[0]; ot += r.m[1]; } earned += r.g; rows.unshift(r); });
      p.appendChild(el('p', 'lbcount', rows.length ? t('lb_days') + ': ' + B.r2(days) + (ot ? ' · ' + t('lb_ot') + ': ' + B.r2(ot) + ' ' + t('lb_hours') : '') + ' · ' + money(B.r2(earned)) : t('lb_no_days')));
      rows.forEach(function (r) {
        if (r.t === 'job') { ul.appendChild(withDate(piece().line({ id: r.id, r: r.j }, id), r.d)); return; }
        if (r.t === 'sal') { ul.appendChild(item('🗓️', '', t('pk_sal'), [siteName(r.s)], money(r.g))); return; }
        var c = r.m[0] === 1 ? 'y' : r.m[0] ? 'f' : 'n'; ul.appendChild(press(item(r.m[0] === 1 ? '✓' : r.m[0] ? '½' : '✗', 'lbi ' + c, h.fmtDate(r.d) + ' · ' + weekday(r.d), [siteName(r.s) + (r.m[1] ? ' · +' + r.m[1] + ' ' + t('lb_hours') : '')], r.g ? money(r.g) : ''), function () { if (rec(r.s)) go('site', { site: r.s, date: r.d }); }));
      });
      p.appendChild(ul); box.appendChild(p);
      var ps = B.list(lab(), 'p').filter(function (x) { return x.r.w[id]; }); if (ps.length) payList(ps, id);
    }

    /* ---------- forms ---------- */
    /* build(m, err) adds the boxes; send() returns an error text, or null when it is done */
    function form(title, saveLabel, build) {
      var ov = el('div', 'overlay open sheetov debtwin lbwin'), m = el('form', 'modal'), E = el('p', 'err'), sv = el('button', 'primary', saveLabel || t('save')), f = el('div', 'row entryfoot'), busy = false;
      m.noValidate = true; m.autocomplete = 'off'; m.setAttribute('role', 'dialog'); E.setAttribute('role', 'alert'); m.appendChild(el('h2', null, title)); sv.type = 'submit';
      function close() { if (ov.parentNode) ov.parentNode.removeChild(ov); }
      var send = build(m, sv, function () { ov._dirty = true; });
      m.appendChild(E); f.appendChild(btn(t('cancel'), '', function () { if (ov._close) ov._close(); else close(); })); f.appendChild(sv); m.appendChild(f);
      m.addEventListener('submit', function (ev) { ev.preventDefault(); if (busy) return; busy = true; try { root.CBAsk.after(send(), function (e) { busy = false; if (e) { E.textContent = e; E.scrollIntoView({ block: 'nearest' }); return; } if (e === null) close(); }); } catch (x) { busy = false; throw x; } });
      ov.addEventListener('click', function (e) { if (e.target === ov) h.dismiss(ov); });
      ov.appendChild(m); document.body.appendChild(ov);
    }
    function field(m, label, node) { var l = el(/INPUT|SELECT/.test(node.tagName) ? 'label' : 'div', 'field'); l.appendChild(el('span', null, label)); l.appendChild(node); m.appendChild(l); return l; }
    function text(v, max, ph, type) { var i = el('input'); i.type = type || 'text'; i.maxLength = max; i.value = v || ''; if (ph) { i.placeholder = ph; i.setAttribute('aria-label', ph); } return i; }
    function number(v, ph) { var i = el('input'); i.type = 'number'; i.step = '0.01'; i.min = '0'; i.inputMode = 'decimal'; i.value = v || ''; if (ph) i.placeholder = ph; return i; }
    function select(opts, v) { var s = el('select'); opts.forEach(function (o) { var x = el('option', null, o[1]); x.value = o[0]; s.appendChild(x); }); s.value = v; if (s.selectedIndex < 0) s.selectedIndex = 0; return s; }
    function bookOpts() { return h.books().map(function (b) { return [b.id, b.name]; }); }
    function bookId(site) { var b = bookOf(site); return b && h.books().some(function (x) { return x.id === b.id; }) ? b.id : ''; }

    function siteForm(id) {
      var s = id ? rec(id) : null, touched = !!id;
      form(t(id ? 'lb_edit_site' : 'lb_add_site'), '', function (m, sv, dirty) {
        var n = text(s && s.n, 40, t('lb_site_name')), bk = s && bookOf(id), opts = bookOpts().concat([['+', '+ ' + t('lb_new_book')], ['', t('lb_no_book')]]); if (bk && !bookId(id)) opts.unshift([bk.id, bk.name]);
        var b = select(opts, s ? (bk ? bk.id : '') : h.current());
        b.addEventListener('change', function () { touched = true; }); n.addEventListener('input', function () { if (touched) return; var k = n.value.trim().toLowerCase(), f = h.books().filter(function (x) { return x.name.toLowerCase() === k; })[0]; b.value = f ? f.id : h.current(); });
        var ty = select(B.TYPES.map(function (k) { return [k, ICON[k] + ' ' + t('tp_' + k)]; }), typeOf(s)); field(m, t('lb_site_name'), n); field(m, t('tp'), ty); field(m, t('lb_book'), b); var pd = pdField(m, s ? B.sitePd(lab(), id, today()) : null, false, dirty), tx = tax().siteField(m, s, dirty); setTimeout(function () { if (!id) n.focus(); }, 60);
        return function () {
          var v = n.value.trim(), day = pd(); if (!v) { n.focus(); return t('required'); } if (!day) return t('pd_bad');
          var ref = b.value === '+' ? h.newBook(v) : b.value ? h.bookRef(b.value) : '', r = { k: 's', n: v.slice(0, 40), b: ref }; if (s && s.c) r.c = 1; if (s && s.o) r.o = s.o; r.t = ty.value; r.pd = day; if (tx()) r.tx = tx();
          var k = id || B.newId('s'); B.put(lab(), k, B.clean(r)); if (!id) { ui.page = 'site'; ui.site = k; ui.date = today(); } done(); return null;
        };
      });
    }
    function siteMenu(id) {
      var s = rec(id), inUse = B.used(lab(), id);
      h.actionSheet(s.n, [{ label: '✏️ ' + t('lb_edit_site'), run: function () { siteForm(id); } },
        { label: s.c ? '🔓 ' + t('lb_reopen') : '🔒 ' + t('lb_close'), run: async function () {
          var due = 0; if (!s.c) B.dues(lab(), today(), id, '').rows.forEach(function (r) { due += r.due; });
          if (due && !await window.CBAsk.ask(t('lb_close_due', { a: money(B.r2(due)) }), { yes: 'close' })) return; var sal = s.c ? [] : B.workers(lab()).filter(function (w) { var q = B.rateOn(w.r, today()); return q.k === 'm' && q.s === id; }); if (sal.length && !await window.CBAsk.ask(t('pk_close_m', { n: sal.map(function (w) { return w.r.n; }).join(', ') }), { yes: 'close' })) return; sal.forEach(function (w) { var x = clone(w.r); if (B.stopPay(x, today())) B.put(lab(), w.id, x); });
          var r = clone(s); if (s.c) delete r.c; else r.c = 1; B.put(lab(), id, r); if (r.c) ui.page = 'home'; done(); } }
      ].concat(inUse ? [] : [{ label: t('delete'), danger: true, run: async function () { if (await window.CBAsk.ask(t('lb_del_q', { n: s.n }), { yes: 'del', danger: true })) { B.drop(lab(), id); ui.page = 'home'; done(); } } }]));
    }

    function addWorker(siteId) {
      root.CBDebts.choose({ el: el, btn: btn, t: t, phoneBook: h.phoneBook, groups: function () {
        var W = B.workers(lab()).filter(function (w) { return siteId && (w.r.z || w.r.s.indexOf(siteId) < 0); }), names = {}; B.workers(lab()).forEach(function (w) { names[L.personKey(w.r.n)] = 1; });
        var ct = h.state().contacts.filter(function (c) { var k = L.personKey(c.name); if (names[k]) return false; names[k] = 1; return true; }).sort(function (a, b) { return a.name.localeCompare(b.name); });
        return [[t('lb_workers'), W.map(function (w) { return { name: w.r.n, phone: w.r.ph, info: w.r.j }; })], [t('d_contacts'), ct.map(function (c) { return { name: c.name, phone: c.phone }; })]];
      } }, '', async function (name, phone) {
        var k = L.personKey(name), same = B.workers(lab()).filter(function (w) { return L.personKey(w.r.n) === k; }), old = siteId && same.filter(function (w) { return (w.r.z || w.r.s.indexOf(siteId) < 0) && (!phone || w.r.ph === phone || !w.r.ph); })[0];
        if (old) { var r = clone(old.r); delete r.z; if (r.s.indexOf(siteId) < 0) r.s.push(siteId); B.put(lab(), old.id, r); done(); return; }
        if (same.length && !await window.CBAsk.ask(t('lb_exists', { n: name }), { yes: 'add' })) return;
        workerForm('', { n: name, ph: phone, s: siteId ? [siteId] : [] });
      });
    }
    function workerForm(id, pre) {
      var w = id ? rec(id) : pre, at = (w.s || []).slice(), cur = id ? B.rateOn(w, today()) : { r: 0, k: '' }, lastO = id && w.rt.length ? w.rt.filter(function (x) { return x.d <= today(); }).slice(-1)[0] : null, oldO = lastO ? lastO.o : 0;
      var open = B.sites(lab()).filter(function (s) { return !s.r.c || at.indexOf(s.id) >= 0; }); if (!id && !at.length && open.length === 1) at = [open[0].id];
      form(t(id ? 'lb_edit_worker' : 'lb_add_worker'), '', function (m, sv, dirty) {
        var n = text(w.n, 60, t('d_name')), ph = text(w.ph, 30, t('phone') + ' (' + t('optional') + ')', 'tel'), j = text(w.j, 40, t('lb_job') + ' (' + t('optional') + ')'), a = number(cur.r, ''), o = number(oldO, ''), from = today(), F = el('div'), jc = el('div', 'chips lbjobs'), sc = el('div', 'chips');
        m.appendChild(n); m.appendChild(ph); m.appendChild(j);
        var types = {}; at.forEach(function (x) { types[typeOf(rec(x))] = 1; }); var jobs = jobList(Object.keys(types).length ? Object.keys(types) : ['con']);
        function jl() { Array.prototype.forEach.call(jc.children, function (b) { b.classList.toggle('on', b.textContent.toLowerCase() === j.value.trim().toLowerCase()); }); }
        jobs.forEach(function (x) { jc.appendChild(btn(x, '', function () { j.value = x; dirty(); jl(); })); }); j.addEventListener('input', jl); jl(); m.appendChild(jc);
        /* by day, month or piece */
        var kd = cur.k === 'x' ? '' : cur.k, K = select([['', t('pk_d')], ['m', t('pk_m')], ['p', t('pk_p')]], kd), sal = number(cur.a, ''), Q = select(['30', '26'].map(function (n) { return [n, t('pk_q', { n: n })]; }), String(cur.q || 30)), HS = select(B.sites(lab()).filter(function (s) { return !s.r.c || s.id === cur.s; }).map(function (s) { return [s.id, s.r.n]; }), cur.s || at[0] || ''), mb = el('div', 'pcbox'), pn = el('p', 'dnote'); field(m, t('pk'), K);
        var two = el('div', 'lbtwo'); var af = field(two, t('lb_wage'), a); var of = field(two, t('lb_otr'), o); field(mb, t('pk_salary'), sal); field(mb, t('pk_absent'), Q); field(mb, t('pk_home'), HS); m.appendChild(mb); m.appendChild(two); m.appendChild(pn);
        var db = btn(h.fmtDate(from), 'whenbtn', function () { h.pickDate(t('lb_from'), from, function (v) { from = v; db.textContent = h.fmtDate(v); dirty(); }); }); var ff = field(F, t('lb_from'), db); F.appendChild(el('p', 'dnote', t('lb_from_note'))); m.appendChild(F);
        function val(i) { return B.r2(parseFloat(i.value) || 0); }
        function want() { return K.value === 'm' ? { k: 'm', a: val(sal), q: +Q.value, c: cur.k === 'm' ? cur.c : h.cal().id === 'ethiopian' ? 'e' : 'g', s: HS.value, o: val(o) } : K.value === 'p' ? { k: 'p' } : { r: val(a), o: val(o) }; }
        function same() { var v = want(); return (v.k || '') === cur.k && (v.k === 'm' ? v.a === cur.a && v.q === cur.q && v.s === cur.s && v.o === oldO : v.k === 'p' ? true : v.r === cur.r && v.o === oldO); }
        function first() { return !id || !w.rt.length || (!cur.r && !cur.k && w.rt.length < 2); }      // nothing was known about his pay yet
        /* only a salary so far: its first day can be corrected; another amount counts from today */
        var start = id && w.rt.length === 1 && cur.k === 'm' ? w.rt[0].d : '', was = null;
        function look() {
          if (start && same() !== was) { was = same(); from = was ? start : today(); db.textContent = h.fmtDate(from); }
          var k = K.value; mb.hidden = k !== 'm'; af.hidden = k === 'm'; two.hidden = k === 'p'; two.classList.toggle('one', k === 'm'); pn.hidden = !k; pn.textContent = k ? t('pk_' + k + '_note') : '';
          o.placeholder = t('lb_otr_ph', { a: B.r2((k === 'm' ? val(sal) / +Q.value : val(a)) / 8) }); F.hidden = start && was ? false : same() || (first() && k !== 'm'); ff.firstChild.textContent = t(first() || (start && was) ? 'pk_since' : k === cur.k && !k ? 'lb_from' : 'pk_from'); F.lastChild.hidden = first() || !!(start && was);
        } [a, o, sal].forEach(function (x) { x.addEventListener('input', look); }); [K, Q, HS].forEach(function (x) { x.addEventListener('change', look); }); look();
        if (open.length) { open.forEach(function (s) { var b = btn(s.r.n, at.indexOf(s.id) >= 0 ? 'on' : '', function () { var i = at.indexOf(s.id); if (i < 0) at.push(s.id); else at.splice(i, 1); b.classList.toggle('on', i < 0); b.setAttribute('aria-pressed', i < 0 ? 'true' : 'false'); dirty(); }); b.setAttribute('aria-pressed', at.indexOf(s.id) >= 0 ? 'true' : 'false'); sc.appendChild(b); }); field(m, t('lb_works_at'), sc); }
        var pd = pdField(m, w.pd || null, true, dirty), tf = tax().workerField(m, w);
        if (!id) setTimeout(function () { (w.n ? a : n).focus(); }, 60);
        return function () {
          var v = n.value.trim(), y = want(); if (!v) { n.focus(); return t('required'); } if (y.r < 0 || y.o < 0) return t('d_need_amt'); if (y.k === 'm') { if (!(y.a > 0)) { sal.focus(); return t('pk_need_sal'); } if (!y.s) return t('pk_need_home'); if (at.indexOf(y.s) < 0) at.push(y.s); } var day = pd(); if (day === false) return t('pd_bad');
          var q = { k: 'w', n: v, ph: ph.value, j: j.value, s: at, rt: id ? clone(w.rt) : [] }; if (w.z) q.z = 1; if (day) q.pd = day; Object.assign(q, tf());
          if (!same() || !q.rt.length || (start && from !== start)) { if (first() || (start && same())) q.rt = []; B.setPay(q, from, y); }      // the first wage counts for the days already marked
          var k = id || B.newId('w'); B.put(lab(), k, B.clean(q)); if (id && w.n !== v) h.bank.renamed(id, v); done(); return null;
        };
      });
    }
    function workerMenu(id) {
      var w = rec(id);
      h.actionSheet(w.n, [{ label: '✏️ ' + t('lb_edit_worker'), run: function () { workerForm(id, {}); } }, { label: w.z ? '↩ ' + t('lb_return') : '🚪 ' + t('lb_leave'), run: function () { var r = clone(w); if (w.z) { delete r.z; B.resumePay(r, today()); } else { r.z = 1; B.stopPay(r, today()); } B.put(lab(), id, r); done(); } }]
        .concat(B.used(lab(), id) ? [] : [{ label: t('delete'), danger: true, run: async function () { if (await window.CBAsk.ask(t('lb_del_q', { n: w.n }), { yes: 'del', danger: true })) { B.drop(lab(), id); done(); } } }]));
    }
    function otForm(name, x, set) {
      form(t('lb_ot') + ' – ' + name, '', function (m, sv, dirty) {
        var i = number(x && x[1], '0'), c = el('div', 'chips'); i.step = '0.5'; i.max = '24'; i.setAttribute('aria-label', t('lb_ot_h')); [1, 2, 3, 4].forEach(function (n) { c.appendChild(btn('+' + n, '', function () { i.value = n; dirty(); })); }); c.appendChild(btn(t('lb_no_ot'), '', function () { i.value = ''; dirty(); }));
        field(m, t('lb_ot_h'), i); m.appendChild(c);
        return function () { var n = B.r2(parseFloat(i.value) || 0); if (n < 0 || n > 24) return '0 – 24'; if (n || (x && x[1])) set([x ? x[0] : 1, n]); return null; };
      });
    }

    /* make a payment and its entry in the book */
    function record(p, book, party, how) {
      p.k = 'p'; var c = B.clean(p); if (!c) return '';
      var cash = cashOf(c); if (book && cash) c.e = h.cash(book, { amount: cash, date: c.d, time: c.t, note: [siteName(c.s), c.y === 'adv' ? t('lb_advance') : t('lb_wages_note', { d: h.fmtDate(c.to) }), party ? '' : names(c), c.n].filter(Boolean).join(' · '), party: party, mode: how.mode, acc: party ? (c.w[c.r || Object.keys(c.w)[0]] || [])[2] || '' : '', photos: how.photos() }) || 0;
      var id = B.newId('p'); B.put(lab(), id, c); return id;
    }
    function undo(ids) { ids.forEach(function (id) { var p = rec(id); if (!p) return; if (p.e) h.removeEntry(p.e); B.drop(lab(), id); }); done(); }

    function advForm(siteId, workerId) {
      var W = B.workers(lab()).filter(function (w) { return !w.r.z && (!siteId || w.r.s.indexOf(siteId) >= 0); }), S = B.sites(lab()).filter(function (s) { return !s.r.c; });
      if (!workerId && !W.length) { h.toast(t('lb_no_crew')); return; } if (!S.length) { h.toast(t('lb_empty')); return; }
      form(t('lb_give_adv') + (workerId ? ' – ' + rec(workerId).n : siteId ? ' – ' + rec(siteId).n : ''), '', function (m, sv, dirty) {
        var ws = null, ss = null, hint = el('p', 'dnote'), touched = false;
        if (!workerId) { ws = select([['', t('d_choose')]].concat(W.map(function (w) { return [w.id, w.r.n + (w.r.j ? ' · ' + w.r.j : '')]; })), ''); field(m, t('lb_worker'), ws); }
        if (!siteId) { ss = select(S.map(function (s) { return [s.id, s.r.n]; }), S[0].id); field(m, t('lb_site'), ss); }
        var A = h.amount('', look); m.appendChild(A.node); m.appendChild(hint); var WH = h.when(today(), L.nowTime(), dirty); m.appendChild(WH.node);
        var b = select(bookOpts().concat([['', t('lb_no_book')]]), ''), W2 = how(m, function () { return who() ? person(who()) : null; }, dirty); field(m, t('lb_book'), b); b.addEventListener('change', function () { touched = true; });
        var N = text('', 80, t('d_note') + ' (' + t('optional') + ')'); m.appendChild(N); var PH = photos(m, b);
        function who() { return workerId || ws.value; } function where() { return siteId || ss.value; }
        function start() { var w = rec(who()), at = w && w.s.filter(function (x) { return S.some(function (s) { return s.id === x; }); }); if (ss && at && at.length) ss.value = at[0]; }
        function look() { if (!touched) b.value = bookId(where()); PH.look(); var w = who(), left = w ? B.total(B.sums(lab(), '', today())[w], 'left') : 0; hint.hidden = !w; hint.textContent = t(left < 0 ? 'lb_he_owes' : 'lb_to_get') + ': ' + money(Math.abs(left)); }
        if (ws) ws.addEventListener('change', function () { start(); look(); W2.fresh(); }); if (ss) ss.addEventListener('change', look); start(); look();
        return async function () {
          var w = who(), a = B.r2(parseFloat(A.input.value) || 0); if (!w) return t('d_choose_first'); if (!(a > 0)) { A.input.focus(); return t('d_need_amt'); }
          if (!await W2.sure([[rec(w).n, W2.acc()]])) return undefined;
          var x = {}; x[w] = [a, {}, h.bank.ref(W2.acc())]; var id = record({ y: 'adv', s: where(), d: WH.date(), t: WH.time(), n: N.value, w: x }, b.value, rec(w).n, { mode: W2.mode(), photos: PH.take }); PH.done(); done();
          h.toast(t('lb_adv_toast', { a: money(a) }), { label: t('undo'), run: function () { undo([id]); } }); return null;
        };
      });
    }

    function payForm(siteId, workerId) {
      form(t('lb_pay') + ' – ' + (siteId ? rec(siteId).n : rec(workerId).n), '', function (m, sv, dirty) {
        var to = today(), st = siteId ? status(siteId) : null, rows = [], list = el('div', 'lbpaylist'), none = el('p', 'dnote'), tot = el('p', 'lbtotal'), kept = el('p', 'dnote');
        var tb = btn(h.fmtDate(to), 'whenbtn', function () { h.pickDate(t('lb_up_to'), to, function (v) { to = v > today() ? today() : v; tb.textContent = h.fmtDate(to); dirty(); load(); }); }); field(m, t('lb_up_to'), tb);
        if (st && st.due && st.to && Object.keys(st.rows).some(function (w) { return !rec(w).pd; })) { to = st.to; tb.textContent = h.fmtDate(to); } else if (!st) { B.dues(lab(), to, '', workerId).rows.forEach(function (r) { var x = status(r.s), p = rec(workerId).pd, k = p ? B.lastPayday(p, today(), h.cal()) : -1, d = !x.rows[workerId] ? '' : p ? B.payday(p, k, h.cal()) : x.to; if (d && (to === today() || d > to)) to = d; }); tb.textContent = h.fmtDate(to); }
        if (st && st.to) m.appendChild(el('p', 'dnote', '📅 ' + t('pd_period', { p: pdName(B.sitePd(lab(), siteId, today())), a: h.fmtDate(st.from), b: h.fmtDate(st.to) })));
        var W2 = how(m, function () { return workerId ? person(workerId) : null; }, dirty, siteId ? function () { rows.forEach(function (r) { r.bk.draw(); }); if (LB) LB.fresh(); } : null);
        var TM = siteId ? piece().teams(siteId) : {}, tk = Object.keys(TM).filter(function (g) { return TM[g].m.length > 1 && rec(TM[g].l); }), RC = tk.length ? select([['', t('pc_to_each')]].concat(tk.map(function (g) { return [g, t('pc_to_leader', { n: rec(TM[g].l).n, g: TM[g].n })]; })), '') : null, LB = null;
        function team() { return RC && RC.value ? TM[RC.value] : null; }
        if (RC) { field(m, t('pc_to'), RC); LB = h.bank.field({ who: function () { var g = team(); return g ? person(g.l) : null; }, mode: function () { return team() ? W2.mode() : ''; }, pick: dirty }); m.appendChild(LB.node); RC.addEventListener('change', function () { var g = team(); rows.forEach(function (r) { r.c.checked = g ? g.m.indexOf(r.w) >= 0 : true; r.bk.draw(); }); LB.fresh(); sum(); }); }
        m.appendChild(list); m.appendChild(none); m.appendChild(tot); m.appendChild(kept);
        var b = select((siteId ? [] : [['own', t('lb_own_book')]]).concat(bookOpts(), [['', t('lb_no_book')]]), siteId ? bookId(siteId) : 'own'); field(m, t('lb_book'), b);
        var WH = h.when(today(), L.nowTime(), dirty); field(m, t('lb_paid_on'), WH.node); var N = text('', 80, t('d_note') + ' (' + t('optional') + ')'); m.appendChild(N); var PH = photos(m, b); PH.look();
        function load() {
          var D = B.dues(lab(), to, siteId, workerId), all = {}, txOn = B.taxed(lab()); list.textContent = ''; if (txOn || D.rows.some(function (r) { return rec(r.w).pn; })) B.dues(lab(), to, '', workerId).rows.forEach(function (r) { (all[r.w] = all[r.w] || {})[r.s] = r.due; }); rows = D.rows.filter(function (r) { return r.due > 0 || Object.keys(r.off).length; });
          rows.forEach(function (r) {
            var lf = Object.assign({}, all[r.w]); lf[r.s] = r.due; r.kp = txOn || rec(r.w).pn ? B.keep(lab(), r.w, to, r.s, lf) : { tax: 0, pen: 0 }; r.net = B.r2(r.due - r.kp.tax - r.kp.pen);
            var l = el('div', 'lbpr'), c = el('input'), me = el('label', 'meta'), i = number(r.net, '0'), nt = el('div', 'detail late'); c.type = 'checkbox'; c.checked = !st || !st.due || !rec(r.w).pd || !!st.rows[r.w]; c.id = 'lp' + r.w + r.s; me.htmlFor = c.id;
            me.appendChild(el('div', 'title', siteId ? rec(r.w).n : siteName(r.s))); me.appendChild(el('div', 'detail', t('lb_to_get') + ': ' + money(r.due))); Object.keys(r.off).forEach(function (s) { me.appendChild(el('div', 'detail', '− ' + t('lb_off', { a: money(r.off[s]), s: siteName(s) }))); }); tax().lines(me, r.kp.tax, r.kp.pen); var dt = B.taxed(lab(), r.s) ? tax().daysText(r.w, to, false) : ''; if (dt) me.appendChild(el('div', 'detail', dt)); me.appendChild(nt);
            i.setAttribute('aria-label', (siteId ? rec(r.w).n : siteName(r.s)) + ': ' + t('amount')); r.c = c; r.i = i; r.nt = nt; c.addEventListener('change', sum); i.addEventListener('input', sum); l.appendChild(c); l.appendChild(me); l.appendChild(i); list.appendChild(l); if (siteId) { r.bk = h.bank.field({ who: function () { return person(r.w); }, mode: function () { return team() ? '' : W2.mode(); }, pick: dirty }); l.appendChild(r.bk.node); }
          });
          if (!rows.length) list.appendChild(el('p', 'muted', t('lb_nobody'))); none.hidden = !D.none; none.textContent = D.none ? t('lb_none_left', { n: D.none }) : ''; sum();
        }
        function val(r) { return Math.max(0, B.r2(parseFloat(r.i.value) || 0)); }
        function sum() { var n = 0, kt = 0, kp = 0; rows.forEach(function (r) { r.i.disabled = !r.c.checked; var v = val(r), x = B.r2(v - r.net); r.nt.textContent = r.c.checked && x > 0 ? t('lb_more', { a: money(x) }) : ''; if (r.c.checked) { n += v; kt += r.kp.tax; kp += r.kp.pen; } }); n = B.r2(n); tot.textContent = t('lb_total') + ': ' + money(n); tot.hidden = rows.length < 2; kept.hidden = !(kt || kp); kept.textContent = [kt ? t('tx_kept', { t: money(B.r2(kt)) }) : '', kp ? t('tx_kept_p', { p: money(B.r2(kp)) }) : ''].filter(Boolean).join(' · '); sv.textContent = n ? t('lb_pay_btn', { a: money(n) }) : t('save'); sv.disabled = !rows.length; }
        load();
        return async function () {
          var by = {}, n = 0; rows.forEach(function (r) { if (!r.c.checked || !(val(r) > 0 || Object.keys(r.off).length || r.kp.tax || r.kp.pen)) return; (by[r.s] = by[r.s] || {})[r.w] = [val(r), r.off]; n += val(r); });
          var S = Object.keys(by); if (!S.length) return t('lb_pick_one');
          if (b.value === 'own' && S.some(function (s) { return !bookId(s) && rec(s) && rec(s).b; })) return t('lb_book_gone');
          var tg = team(), lead = tg ? tg.l : ''; if (lead && (!by[siteId][lead])) lead = Object.keys(by[siteId])[0];
          function accOf(r) { return tg ? (r.w === lead ? LB.value() : null) : siteId ? r.bk.value() : W2.acc(); } var used = rows.filter(function (r) { return (by[r.s] || {})[r.w] && val(r) > 0; }); if (!await W2.sure(tg ? [[rec(lead).n, LB.value()]] : used.map(function (r) { return [rec(r.w).n, accOf(r)]; }))) return undefined;
          used.forEach(function (r) { var a = h.bank.ref(accOf(r)); if (a) by[r.s][r.w].push(a); }); rows.forEach(function (r) { var c = (by[r.s] || {})[r.w]; if (c && (r.kp.tax || r.kp.pen)) { c[2] = c[2] || ''; c[3] = r.kp.tax; c[4] = r.kp.pen; } }); if (tg && !N.value.trim()) N.value = t('pc_to_note', { g: tg.n, n: rec(lead).n });
          var ids = S.map(function (s) { var k = Object.keys(by[s]); return record({ y: 'pay', r: lead, s: s, d: WH.date(), t: WH.time(), to: to, n: N.value, w: by[s] }, b.value === 'own' ? bookId(s) : b.value, lead ? rec(lead).n : k.length === 1 ? rec(k[0]).n : '', { mode: W2.mode(), photos: PH.take }); }); PH.done();
          done(); h.toast(t('lb_paid_toast', { a: money(B.r2(n)) }), { label: t('undo'), run: function () { undo(ids); } }); return null;
        };
      });
    }
    /* cash, bank, mobile money ...; with a bank also the account.  each = the accounts stand in the list, one for each worker */
    function how(m, who, dirty, each) {
      var s = select(['cash', 'bank', 'mobile', 'cheque', 'other'].map(function (k) { return [k, t('mode_' + k)]; }), h.pref('payMode') || 'cash'); field(m, t('bk_mode'), s);
      var F1 = each ? null : h.bank.field({ who: who, mode: function () { return s.value; }, pick: dirty }); if (F1) m.appendChild(F1.node);
      s.addEventListener('change', function () { if (F1) F1.fresh(); else each(); });
      return { mode: function () { h.setPref('payMode', s.value); return s.value; }, acc: function () { return F1 ? F1.value() : null; }, fresh: function () { if (F1) F1.fresh(); },
        /* l = [[name, account]]: asks when one was not verified */
        sure: async function (l) { if (s.value !== 'bank' && s.value !== 'mobile') return true; var bad = l.filter(function (x) { return x[1] && !x[1].v; }).map(function (x) { return x[0]; }), no = l.filter(function (x) { return !x[1]; }).map(function (x) { return x[0]; }); return !bad.length && !no.length || await window.CBAsk.ask([bad.length ? t('bk_warn', { n: bad.join(', ') }) : '', no.length ? t('bk_warn_none', { n: no.join(', ') }) : ''].filter(Boolean).join('\n'), { yes: 'save' }); } };
    }
    /* photos go to the entry in the book; without a book there is no place for them */
    function photos(m, b) {
      var st = h.photoState(), n = 0, w = el('div'); h.photos(w, st); w.appendChild(el('p', 'muted small', t('lb_paid_photo'))); m.appendChild(w); setTimeout(function () { var ov = m.parentNode; if (ov) { ov._photos = st; ov._close = function () { h.rollback(st); ov.parentNode.removeChild(ov); }; } }, 0);
      function look() { w.hidden = !b.value; } b.addEventListener('change', look);
      return { look: look, take: function () { return n++ ? h.copyPhotos(st.ids) : st.ids.slice(); }, done: function () { if (n) h.commit(st); else h.rollback(st); } };
    }
    function openPay(id) {
      var p = rec(id); if (!p) return; var e = p.e ? h.entry(p.e) : null, ov = el('div', 'overlay open sheetov'), m = el('div', 'modal');
      function close() { if (ov.parentNode) ov.parentNode.removeChild(ov); }
      m.appendChild(el('h2', null, t(p.y === 'adv' ? 'lb_advance' : 'lb_paid') + ': ' + money(cashOf(p))));
      m.appendChild(el('p', 'muted', [siteName(p.s), h.fmtDate(p.d) + (p.t ? ' ' + h.fmtTime(p.t) : ''), p.y === 'pay' ? t('lb_wages_note', { d: h.fmtDate(p.to) }) : '', p.r && rec(p.r) ? '👥 → ' + rec(p.r).n : '', e ? '📒 ' + e.b.name + (e.e.mode ? ' · ' + t('mode_' + e.e.mode) : '') : t('lb_no_book'), p.n].filter(Boolean).join(' · ')));
      var l = el('div', 'lbpaylist'); Object.keys(p.w).forEach(function (w) { var r = el('div', 'lbpr'), me = el('div', 'meta'); me.appendChild(el('div', 'title', rec(w) ? rec(w).n : '–')); if (p.w[w][2]) me.appendChild(el('div', 'detail', '🏦 ' + h.bank.label(p.w[w][2]))); Object.keys(p.w[w][1] || {}).forEach(function (s) { me.appendChild(el('div', 'detail', '− ' + t('lb_off', { a: money(p.w[w][1][s]), s: siteName(s) }))); }); tax().lines(me, p.w[w][3], p.w[w][4]); r.appendChild(me); r.appendChild(el('b', null, money(p.w[w][0]))); l.appendChild(r); }); m.appendChild(l); if (e) h.thumbs(m, e.e.photos);
      m.appendChild(btn(t('delete'), 'danger block', async function () { if (e && !h.canChange(e)) { h.toast(h.rights(e.b)); return; } if (!await window.CBAsk.ask(t('lb_del_pay'), { yes: 'del', danger: true })) return; close(); undo([id]); }));
      m.appendChild(btn(t('close'), 'block', close)); ov.addEventListener('click', function (x) { if (x.target === ov) close(); }); ov.appendChild(m); document.body.appendChild(ov);
    }

    /* ---------- sheets to share ---------- */
    function sheetForm(siteId, workerId) {
      var kind = null, nm = null; function signing() { return !!kind && kind.value === 'ps'; }
      var now = today(), cal = h.cal(), to = now, from = L.addDaysStr(now, -6), key = cal.monthKey(from); while (cal.monthKey(L.addDaysStr(from, -1)) === key) from = L.addDaysStr(from, -1);      // this month; in its first days also the month before
      form(t('lb_sheet_t') + (workerId ? ' – ' + rec(workerId).n : ''), 'PDF', function (m, sv, dirty) {
        var two = el('div', 'lbtwo'), a = btn(h.fmtDate(from), 'whenbtn', function () { h.pickDate(t('from'), from, function (v) { from = v; a.textContent = h.fmtDate(v); dirty(); }); }), b = btn(h.fmtDate(to), 'whenbtn', function () { h.pickDate(t('to'), to, function (v) { to = v; b.textContent = h.fmtDate(v); dirty(); }); }), ss = null;
        field(two, t('from'), a); field(two, t('to'), b); m.appendChild(two);
        if (!workerId) { ss = select([['', t('lb_all_sites')]].concat(B.sites(lab()).map(function (s) { return [s.id, s.r.n]; })), siteId); field(m, t('lb_site'), ss); kind = select([['', t('ps_all')], ['ps', t('ps')]], h.pref('sheetKind') || ''); field(m, t('ps_kind'), kind); var bk = siteId && bookOf(siteId), bz = bk && (h.state().businesses || []).filter(function (x) { return x.id === bk.businessId; })[0]; nm = text(h.pref('sheetName') || (bz && bz.name) || '', 60, t('ps_name')); var nf = field(m, t('ps_name'), nm); nf.hidden = !signing(); kind.addEventListener('change', function () { nf.hidden = !signing(); }); }
        function used() { if (kind) h.setPref('sheetKind', kind.value); if (signing()) h.setPref('sheetName', nm.value.trim()); return signing(); }
        function bad() { if (from > to) { var x = from; from = to; to = x; a.textContent = h.fmtDate(from); b.textContent = h.fmtDate(to); } return (new Date(to) - new Date(from)) / 86400000 > 91 ? t('lb_range') : ''; }
        var er = el('p', 'err');
        m.appendChild(btn('📗 Excel', 'block', function () { er.textContent = bad(); if (er.textContent) return; if (used()) h.excel('CallaaBook-payment', tax().workbook(from, to, ss.value, nm.value.trim())); else h.excel('CallaaBook-labour', workbook(from, to, ss ? ss.value : '', workerId)); })); m.appendChild(er);
        return function () { var e = bad(); if (e) return e; if (used()) { var S1 = ss.value, N1 = nm.value.trim(); h.pdfMenu(t('ps'), function () { return tax().model(from, to, S1, N1); }); return null; } h.pdfMenu(t('lb_sheet_t'), function () { return model(from, to, ss ? ss.value : '', workerId); }); return null; };
      });
    }
    function days(from, to) { var out = []; for (var d = from; d <= to && out.length < 92; d = L.addDaysStr(d, 1)) out.push(d); return out; }
    function data(from, to, siteId, workerId) {
      var S = B.sums(lab(), from, to), rows = [], sum = { days: 0, ot: 0, left0: 0, earned: 0, adv: 0, paid: 0, tax: 0, pen: 0, left: 0 };
      B.workers(lab()).forEach(function (w) {
        if (workerId && w.id !== workerId) return; var a = S[w.id], r = { id: w.id, n: w.r.n, j: w.r.j }, any = false; if (!a) return;
        Object.keys(sum).forEach(function (k) { r[k] = 0; Object.keys(a).forEach(function (s) { if (!siteId || s === siteId) r[k] += a[s][k]; }); r[k] = B.r2(r[k]); if (r[k]) any = true; });
        if (!any) return; Object.keys(sum).forEach(function (k) { sum[k] = B.r2(sum[k] + r[k]); }); rows.push(r);
      });
      return { rows: rows, sum: sum };
    }
    /* marks of a worker on a day; more than one site is added up */
    function grid(siteId, from, to) { var G = {}; B.list(lab(), 'd').forEach(function (d) { if (d.r.d < from || d.r.d > to || (siteId && d.r.s !== siteId)) return; Object.keys(d.r.m).forEach(function (w) { var g = G[w] || (G[w] = {}), x = g[d.r.d] || [0, 0], m = d.r.m[w]; g[d.r.d] = [B.r2(x[0] + m[0]), B.r2(x[1] + m[1])]; }); }); return G; }
    function model(from, to, siteId, workerId) {
      var D = data(from, to, siteId, workerId), secs = [], name = workerId ? rec(workerId).n : siteId ? siteName(siteId) : t('lb_all_sites'), M = function (n) { return n ? money(n) : ''; }, kt = D.sum.tax, kp = D.sum.pen;
      function line(r) { return [r.days ? String(r.days) : '', r.ot ? String(r.ot) : '', M(r.left0), M(r.earned), M(r.adv), M(r.paid)].concat(kt ? [M(r.tax)] : [], kp ? [M(r.pen)] : [], [money(r.left)]); }
      if (workerId) {
        var rs = [], ps = [];
        rs = B.ledger(lab(), workerId, from, to);
        secs.push({ title: t('lb_attendance'), cols: [{ h: t('date'), w: 28 }, { h: t('lb_site'), w: 24 }, { h: t('lb_days'), w: 12, n: true }, { h: t('lb_ot_short'), w: 12, n: true }, { h: t('lb_earned'), w: 22, n: true }],
          rows: rs.map(function (r) { return { cells: [r.t === 'sal' ? t('pk_sal') : { a: h.fmtDate(r.d), b: r.t === 'job' ? r.j.n + ' · ' + piece().qtyText(r.j) + (r.j.p ? ' × ' + money(r.j.p) : '') : weekday(r.d) }, siteName(r.s), r.m ? nn(r.m[0]) : '', r.m && r.m[1] ? String(r.m[1]) : '', r.g ? money(r.g) : ''] }; }).concat([{ bold: true, cells: [t('total'), '', String(D.sum.days), D.sum.ot ? String(D.sum.ot) : '', money(D.sum.earned)] }]) });
        B.list(lab(), 'p').filter(function (p) { return p.r.w[workerId] && p.r.d >= from && p.r.d <= to; }).sort(byDay).reverse().forEach(function (p) { var c = p.r.w[workerId]; ps.push({ cells: [h.fmtDate(p.r.d), { a: t(p.r.y === 'adv' ? 'lb_advance' : 'lb_paid'), b: [p.r.n, c[3] ? t('tx_tax') + ' ' + money(c[3]) : '', c[4] ? t('tx_pension') + ' ' + money(c[4]) : ''].filter(Boolean).join(' · ') }, siteName(p.r.s), money(p.r.w[workerId][0])] }); });
        if (ps.length) secs.push({ title: t('lb_payments'), cols: [{ h: t('date'), w: 24 }, { h: t('details'), w: 30 }, { h: t('lb_site'), w: 24 }, { h: t('amount'), w: 22, n: true }], rows: ps });
      } else {
        secs.push({ title: t('lb_due'), cols: [{ h: t('lb_worker'), w: 23 }, { h: t('lb_days'), w: 9, n: true }, { h: t('lb_ot_short'), w: 8, n: true }, { h: t('lb_before'), w: 14, n: true }, { h: t('lb_earned'), w: 15, n: true }, { h: t('lb_advance'), w: 14, n: true }, { h: t('lb_paid'), w: 15, n: true }].concat(kt ? [{ h: t('ps_tax'), w: 12, n: true }] : [], kp ? [{ h: t('tx_pension'), w: 12, n: true }] : [], [{ h: t('lb_left_to_pay'), w: 15, n: true }]),
          rows: D.rows.map(function (r) { return { cells: [{ a: r.n, b: r.j }].concat(line(r)) }; }).concat([{ bold: true, cells: [t('total')].concat(line(D.sum)) }]) });
        var js = workList(from, to, siteId); if (js.length) secs.push({ title: t('pc_work'), cols: [{ h: t('date'), w: 15 }, { h: t('pc_kind'), w: 35 }, { h: t('pc_qty'), w: 16, n: true }, { h: t('pc_price0'), w: 16, n: true }, { h: t('amount'), w: 18, n: true }], rows: js.map(function (x) { return { cells: [h.fmtDate(x.r.d), { a: x.r.n, b: piece().whoText(x.r).replace('👥 ', '') }, piece().qtyText(x.r), M(x.r.p), M(B.jobTotal(x.r))] }; }).concat([{ bold: true, cells: [t('total'), '', '', '', money(B.r2(js.reduce(function (z, x) { return z + B.jobTotal(x.r); }, 0)))] }]) });
        var bl = bankList(D.rows); if (bl.length) secs.push({ title: t('bk_list'), cols: [{ h: t('bk_holder'), w: 27 }, { h: t('bk_bank'), w: 23 }, { h: t('bk_no'), w: 20 }, { h: t('lb_left_to_pay'), w: 15, n: true }, { h: '', w: 15 }], rows: bl.map(function (x) { return { cells: [{ a: x.a.own || x.r.n, b: x.a.own && x.a.own !== x.r.n ? x.r.n : '' }, x.a.bank, x.a.no, money(x.r.left), (x.a.v ? '✓ ' : '⚠ ') + t(x.a.v ? 'bk_ok' : 'bk_not')], color: ['', '', '', '', x.a.v ? 'in' : 'out'] }; }) });
        var G = grid(siteId, from, to), ds = days(from, to), cal = h.cal();
        for (var i = 0; i < ds.length; i += 16) (function (part) {
          var rows = D.rows.filter(function (r) { return part.some(function (d) { return G[r.id] && G[r.id][d]; }); }); if (!rows.length) return;
          secs.push({ title: t('lb_attendance') + ': ' + h.fmtDate(part[0]) + ' – ' + h.fmtDate(part[part.length - 1]), cols: [{ h: t('lb_worker'), w: 24 }].concat(part.map(function (d) { return { h: String(cal.parts ? cal.parts(d).d : +d.slice(8)), w: 76 / 16 }; }), part.length < 16 ? [{ h: '', w: 76 / 16 * (16 - part.length) }] : []),
            rows: rows.map(function (r) { return { cells: [r.n].concat(part.map(function (d) { var m = G[r.id][d]; return !m ? '' : { a: m[0] ? nn(m[0]) : '✗', b: m[1] ? '+' + m[1] : '' }; }), part.length < 16 ? [''] : []) }; }) });
        })(ds.slice(i, i + 16));
      }
      var due = 0, off = false; if (siteId) { B.dues(lab(), to, siteId, '').rows.forEach(function (r) { due += r.due; if (r.due !== r.left) off = true; }); }
      return { title: t('lb_sheet_t') + ' – ' + name, meta: (off ? [[t('lb_due'), money(B.r2(due)) + ' (' + t('lb_off_other') + ')']] : []).concat([[t('period'), h.fmtDate(from) + ' – ' + h.fmtDate(to)], [t('prepared'), h.fmtDate(today()) + (h.myName() ? ' · ' + h.myName() : '')]]),
        totals: [[t('lb_days'), String(D.sum.days)], [t('lb_earned'), money(D.sum.earned)], [t('lb_advance') + ' + ' + t('lb_paid') + (kt || kp ? ' + ' + t('ps_tax') : ''), money(B.r2(D.sum.adv + D.sum.paid + kt + kp))], [t('lb_left_to_pay'), money(D.sum.left), 'out']], sections: secs, foot: 'CallaaBook · ' + name, lang: h.state().settings.lang, file: 'CallaaBook-' + h.safeName(name) + '-' + to };
    }
    function workList(from, to, siteId) { return B.list(lab(), 'j').filter(function (x) { return x.r.d >= from && x.r.d <= to && (!siteId || x.r.s === siteId); }).sort(function (a, b) { return a.r.d < b.r.d ? -1 : a.r.d > b.r.d ? 1 : 0; }); }
    /* workers with something to get and a saved account */
    function bankList(rows) { return rows.map(function (r) { return { r: r, a: r.left > 0 ? h.bank.of(person(r.id))[0] : null }; }).filter(function (x) { return x.a; }); }
    function workbook(from, to, siteId, workerId) {
      var D = data(from, to, siteId, workerId), hs = { b: true, border: 'thin', fill: 'DCE6F1', h: 'center' }, c = { border: 'thin' }, n = { border: 'thin', fmt: '#,##0.00', h: 'right' }, d1 = { border: 'thin', fmt: '0.##', h: 'center' }, name = workerId ? rec(workerId).n : siteId ? siteName(siteId) : t('lb_all_sites');
      function top(title) { return [[{ v: title + ' – ' + name, s: { b: true, sz: 14 } }], [{ v: h.fmtDate(from) + ' – ' + h.fmtDate(to) }], []]; }
      var xk = ['tax', 'pen'].filter(function (q) { return D.sum[q]; }), xt = xk.map(function (q) { return t(q === 'tax' ? 'ps_tax' : 'tx_pension'); });
      var rows = top(t('lb_sheet_t')); rows.push([t('lb_worker'), t('lb_job'), t('lb_days'), t('lb_ot_h'), t('lb_before'), t('lb_earned'), t('lb_advance'), t('lb_paid')].concat(xt, [t('lb_left_to_pay')]).map(function (x) { return { v: x, s: hs }; }));
      D.rows.forEach(function (r) { var k = rows.length + 1; rows.push([{ v: r.n, s: c }, { v: r.j, s: c }, { v: r.days, s: d1 }, { v: r.ot, s: d1 }, { v: r.left0, s: n }, { v: r.earned, s: n }, { v: r.adv, s: n }, { v: r.paid, s: n }].concat(xk.map(function (q) { return { v: r[q], s: n }; }), [{ f: 'E' + k + '+F' + k + '-G' + k + '-H' + k + xk.map(function (q, i) { return '-' + 'IJ'.charAt(i) + k; }).join(''), v: r.left, s: n }])); });
      var a = 5, z = rows.length, bold = function (s) { return Object.assign({}, s, { b: true }); };
      if (D.rows.length) rows.push([{ v: t('total'), s: bold(c) }, { v: '', s: c }].concat(['days', 'ot', 'left0', 'earned', 'adv', 'paid'].concat(xk, ['left']).map(function (k, i) { var L1 = 'CDEFGHIJK'.charAt(i); return { f: 'SUM(' + L1 + a + ':' + L1 + z + ')', v: D.sum[k], s: bold(i < 2 ? d1 : n) }; })));
      var ds = days(from, to), cal = h.cal(), sheets = [{ name: 'Wages', cols: [26, 16, 9, 11, 14, 14, 14, 14, 14, 14, 14].slice(0, 9 + xk.length), rows: rows, landscape: true }], usedN = { Wages: 1, Bank: 1, Work: 1 }, bl = bankList(D.rows), js = workerId ? [] : workList(from, to, siteId);
      if (js.length) sheets.push({ name: 'Work', cols: [13, 24, 36, 10, 10, 13, 15], rows: [[t('date'), t('pc_kind'), t('pc_who'), t('pc_qty'), t('pc_unit'), t('pc_price0'), t('amount')].map(function (x) { return { v: x, s: hs }; })].concat(js.map(function (x, i) { return [{ v: h.fmtDate(x.r.d), s: c }, { v: x.r.n, s: c }, { v: piece().whoText(x.r).replace('👥 ', ''), s: c }, { v: x.r.q, s: d1 }, { v: piece().unitName(x.r.un), s: c }, { v: x.r.p, s: n }, { f: 'ROUND(D' + (i + 2) + '*F' + (i + 2) + ',2)', v: B.jobTotal(x.r), s: n }]; }), [[{ v: t('total'), s: hs }, { v: '', s: hs }, { v: '', s: hs }, { v: '', s: hs }, { v: '', s: hs }, { v: '', s: hs }, { f: 'SUM(G2:G' + (js.length + 1) + ')', v: B.r2(js.reduce(function (z, x) { return z + B.jobTotal(x.r); }, 0)), s: Object.assign({}, n, { b: true }) }]]) });
      if (bl.length) sheets.push({ name: 'Bank', cols: [28, 32, 22, 16, 26, 18], rows: [[t('bk_holder'), t('bk_bank'), t('bk_no'), t('lb_left_to_pay'), t('lb_worker'), ''].map(function (x) { return { v: x, s: hs }; })].concat(bl.map(function (x) { return [{ v: x.a.own || x.r.n, s: c }, { v: x.a.bank, s: c }, { v: String(x.a.no), s: c }, { v: x.r.left, s: n }, { v: x.r.n, s: c }, { v: t(x.a.v ? 'bk_ok' : 'bk_not'), s: c }]; }), [[{ v: t('total'), s: hs }, { v: '', s: hs }, { v: '', s: hs }, { f: 'SUM(D2:D' + (bl.length + 1) + ')', v: B.r2(bl.reduce(function (z, x) { return z + x.r.left; }, 0)), s: Object.assign({}, n, { b: true }) }]]) });
      function col(i) { var s = ''; i++; while (i > 0) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
      B.sites(lab()).forEach(function (s) {
        if (siteId && s.id !== siteId) return; var G = grid(s.id, from, to), W = B.workers(lab()).filter(function (w) { return G[w.id] && (!workerId || w.id === workerId); }); if (!W.length) return;
        var r = [[{ v: t('lb_attendance') + ' – ' + s.r.n, s: { b: true, sz: 14 } }], [{ v: h.fmtDate(from) + ' – ' + h.fmtDate(to) }], []]; r.push([{ v: t('lb_worker'), s: hs }].concat(ds.map(function (d) { var p = cal.parts ? cal.parts(d) : { d: +d.slice(8), m: +d.slice(5, 7) }; return { v: p.d + '/' + p.m, s: hs }; }), [{ v: t('lb_days'), s: hs }, { v: t('lb_ot_h'), s: hs }]));
        W.forEach(function (w) { var k = r.length + 1, td = 0, to1 = 0; r.push([{ v: w.r.n, s: c }].concat(ds.map(function (d) { var m = G[w.id][d]; if (m) { td += m[0]; to1 += m[1]; } return { v: m ? m[0] : '', s: d1 }; }), [{ f: 'SUM(B' + k + ':' + col(ds.length) + k + ')', v: B.r2(td), s: bold(d1) }, { v: B.r2(to1), s: d1 }])); });
        var nm = s.r.n.replace(/[\\\/?*\[\]:']/g, ' ').trim().slice(0, 26) || 'Project', q = nm, i = 2; while (usedN[q]) q = nm + ' ' + i++; usedN[q] = 1; sheets.push({ name: q, cols: [26].concat(ds.map(function () { return 6; }), [9, 11]), rows: r, landscape: true });
      });
      return { sheets: sheets };
    }
    return { render: render, back: back, home: function () { ui.page = 'home'; render(); }, events: function () { var out = [], cal = h.cal(); B.sites(lab()).forEach(function (s) { if (s.r.c) return; var pd = B.sitePd(lab(), s.id, today()), k = B.lastPayday(pd, L.addDaysStr(today(), -1), cal), due = 0; B.dues(lab(), today(), s.id, '').rows.forEach(function (r) { due += r.due; }); for (var i = 1; i <= 3; i++) out.push({ d: B.payday(pd, k + i, cal), title: t('pd_nt', { s: s.r.n }), text: t('lb_due') + (due ? ': ' + money(B.r2(due)) : '') }); }); return out; }, showGiven: function (id) { go('given', { given: id, date: '' }); }, open: openPay, paymentOf: paymentOf };
  };
})(window);
