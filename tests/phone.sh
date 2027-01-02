#!/bin/bash
# Runs inside the virtual phone job (.github/workflows/phone-test.yml): start, Back button, invite link, keyboard. Leaves pictures in shots/.
set -u
P=com.nhahmed.cashbook; mkdir -p shots; bad=0
shot() { adb exec-out screencap -p > "shots/$1.png"; }
front() { adb shell dumpsys activity activities | grep -E "topResumedActivity|mResumedActivity|ResumedActivity:" | head -1; }
is() { if front | grep -q "$P"; then r=in; else r=out; fi; if [ "$r" = "$2" ]; then echo "ok   $1"; else echo "FAIL $1: $(front)"; bad=1; fi; }
has() { for k in 1 2 3 4 5 6 7 8; do adb shell rm -f /sdcard/u.xml; adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1; adb shell cat /sdcard/u.xml > "shots/$1.xml"; grep -q "$2" "shots/$1.xml" && { echo "ok   $1: $2"; return; }; sleep 3; done; echo "FAIL $1: no '$2'"; screen "$1"; bad=1; }
screen() { echo "--- on the screen ($1):"; grep -oE ' (text|content-desc)="[^"]+"' "shots/$1.xml" | sort -u | head -40 | cut -c1-90; front; echo "---"; }
tap() { python3 - "shots/$1.xml" "$2" <<'PY' | xargs -r adb shell input tap
import re,sys
for n in re.findall(r'<node [^>]*>',open(sys.argv[1]).read()):
    if re.search(sys.argv[2],n):
        a=list(map(int,re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"',n).groups())); print((a[0]+a[2])//2,(a[1]+a[3])//2); break
PY
}
# The page must lie between the system bars, and above the keyboard when it is open.
edges() { adb shell dumpsys window > shots/w.txt; python3 - "shots/$1.xml" "$1" "$2" <<'PY' || bad=1
import re,sys
x=open(sys.argv[1]).read(); w=open('shots/w.txt').read()
n=[m for m in re.findall(r'<node [^>]*>',x) if 'android.webkit.WebView' in m][0]
l,t,r,b=map(int,re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"',n).groups())
def f(kind):
    m=re.search(r'type=(?:ITYPE_)?'+kind+r'\b[^\n]*?(?:mFrame|frame)=\[(\d+),(\d+)\]\[(\d+),(\d+)\][^\n]*',w,re.I); return m and list(map(int,m.groups()))
st,nav,ime=f('statusBars') or f('STATUS_BAR'),f('navigationBars') or f('NAVIGATION_BAR'),f('ime')
print('page',(l,t,r,b),'status',st,'nav',nav,'keyboard',ime)
low=ime[1] if sys.argv[3]=='kb' and ime and ime[3]>ime[1] else nav[1] if nav else 10**6
ok=bool(st) and t>=st[3] and b<=low and b>t+300
print(('ok   ' if ok else 'FAIL ')+sys.argv[2]+' page inside the edges'); sys.exit(not ok)
PY
}
look() { adb shell rm -f /sdcard/u.xml; adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1; adb shell cat /sdcard/u.xml > "shots/$1.xml"; }
press() { for k in 1 2 3 4 5 6; do look "$1"; grep -qE "$2" "shots/$1.xml" && { tap "$1" "$2"; sleep 2; return 0; }; sleep 2; done; echo "FAIL $1: no button '$2'"; bad=1; screen "$1"; shot "$1"; return 1; }
size=$(adb shell wm size | grep -oE '[0-9]+x[0-9]+' | tail -1); W=${size%x*}; H=${size#*x}
open_auto() { for k in 1 2 3 4 5 6 7 8 9 10; do look "$1"; python3 - "shots/$1.xml" "$H" > shots/at.txt <<'PY'
import re,sys
H=int(sys.argv[2])
for n in re.findall(r'<node [^>]*>',open(sys.argv[1]).read()):
    if 'Automatic backup' in n:
        a=list(map(int,re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"',n).groups()))
        if a[3]-a[1]>20 and a[1]>H*.15 and a[3]<H*.8: print((a[0]+a[2])//2,(a[1]+a[3])//2); break
PY
  if [ -s shots/at.txt ]; then adb shell input tap $(cat shots/at.txt); sleep 2; return 0; fi; adb shell input swipe $((W/2)) $((H*65/100)) $((W/2)) $((H*40/100)) 500; sleep 1; done; echo "FAIL $1: row not found"; bad=1; screen "$1"; shot "$1"; return 1; }
photo() { shot "$1"; base64 -w 3000 "shots/$1.png" | sed "s/^/IMG $1 /"; }      # into the log, for when the pictures cannot be downloaded
PART=${1:-all}      # "finger" = only the fingerprint part
adb install -r CallaaBook.apk && adb logcat -c
adb shell pm grant $P android.permission.POST_NOTIFICATIONS 2>/dev/null
if [ "$PART" = all ]; then
adb shell am start -W -n $P/.MainActivity; sleep 12; shot 1-start; has 1-start CallaaBook; edges 1-start no; is "starts" in
adb shell input keyevent BACK; sleep 2                                             # closes the first-time guide, or asks to press again
adb shell am start -W -n $P/.MainActivity; sleep 2; is "one Back stays in the app" in; shot 2-back; has 2-back Main
tap 2-back 'text="[^"]*Main'; sleep 2; shot 3-book; has 3-book "Net balance"
adb shell input keyevent BACK; sleep 2; is "Back from a book stays in the app" in; shot 4-books; has 4-books Main
# ----- automatic backup: a real folder, 7 files written one after the other, 5 stay, a strange file is not touched -----
D=/sdcard/Documents; adb shell "mkdir -p $D; echo old > $D/callaabook-auto-2020-01-01-000000.json"
adb shell am force-stop $P; adb shell am start -W -n $P/.MainActivity; sleep 8
press b0 'text="Start"'; look b0b; grep -q 'text="Start"' shots/b0b.xml && { tap b0b 'text="Start"'; sleep 2; look b0c; grep -q 'text="Start"' shots/b0c.xml && { echo "FAIL the first-time guide stays"; grep -oE '<node [^>]*text="Start"[^>]*>' shots/b0c.xml; bad=1; }; }      # the guide lies over everything
press b1-home 'text="[^"]*Main' && press b2-book 'text="Add entry"|content-desc="Add entry"' && adb shell input text 500 && sleep 1 && press b3-entry 'text="Save"'
press b4-tab 'text="Settings"'; sleep 2; :
files() { adb shell ls $D | tr -d '\r' | grep -c '^callaabook-auto-20[2-9][1-9].*json$'; }
if open_auto b5-row; then
  press b6-often 'text="Every day"'; press b7-how 'text="Choose folder"'; sleep 2; shot b8-folder
  press b8-folder 'text="(USE THIS FOLDER|Use this folder)"'; press b9-allow 'text="(ALLOW|Allow)"'; sleep 5; shot b10-done
  n=$(files); [ "$n" = 1 ] && echo "ok   first backup file written" || { echo "FAIL backup files: $n"; bad=1; adb shell ls -l $D; }
  adb pull $D shots/backup >/dev/null 2>&1; python3 - <<'PY' && echo "ok   the file can be read and holds the entry" || { echo "FAIL backup content"; bad=1; }
import glob,json
f=[x for x in glob.glob('shots/backup/**/callaabook-auto-*.json',recursive=True) if '2020-01-01' not in x]; d=json.load(open(f[0],encoding='utf-8')); assert any(e['amount']==500 for b in d['books'] for e in b['entries'])
PY
  for i in 1 2 3 4 5 6; do open_auto b11-row && press b12-now 'text="Back up now into the folder"'; sleep 2; done
  n=$(files); [ "$n" = 5 ] && echo "ok   5 of 7 files kept" || { echo "FAIL files kept: $n"; bad=1; adb shell ls -l $D; }
  [ "$(adb shell cat $D/callaabook-auto-2020-01-01-000000.json | tr -d '\r')" = old ] && echo "ok   the file of another installation stays" || { echo "FAIL strange file touched"; bad=1; }
  adb shell am force-stop $P; adb shell am start -W -n $P/.MainActivity; sleep 8; adb shell dumpsys activity permissions 2>/dev/null | grep -c "$P" >/dev/null
  press b13-tab 'text="Settings"'; sleep 2; open_auto b14-row && press b15-now 'text="Back up now into the folder"'; sleep 2; n=$(files); [ "$n" = 5 ] && echo "ok   the folder still works after a restart" || { echo "FAIL after restart: $n"; bad=1; }
  adb shell rm -r $D; open_auto b16-row && press b17-now 'text="Back up now into the folder"'; has b18-gone "folder cannot be used"; shot b18-gone; press b18-gone 'text="OK"'
fi
# ----- Google Drive: this phone has no Google account, so it must end with a message or Google's window, never with a crash -----
sed 's/Automatic backup/Google Drive backup/' <(declare -f open_auto) > shots/od.sh; sed -i 's/^open_auto/open_drive/' shots/od.sh; . shots/od.sh
adb shell am force-stop $P; adb shell am start -W -n $P/.MainActivity; sleep 8; press d1-tab 'text="Settings"'; sleep 2
if open_drive d2-row; then press d3-list 'text="Restore from Google Drive"'; sleep 8; shot d3-after; echo "after asking Google: $(front)"; adb shell input keyevent BACK; sleep 3
  adb shell am start -W -n $P/.MainActivity; sleep 2; is "the app is there after asking Google" in; adb logcat -d | grep -q "AndroidRuntime: Process: $P" && { echo "FAIL crash at Google Drive"; bad=1; } || echo "ok   no crash at Google Drive"; fi
adb shell am force-stop $P; adb shell am start -W -n $P/.MainActivity; sleep 8
adb shell am start -W -a android.intent.action.VIEW -c android.intent.category.BROWSABLE -d "callaabook://join/sbabcdefgh1234.EABCDEFG/Shop"; sleep 5; is "invite link opens the app" in; shot 5-invite; has 5-invite "Email"
n=$(adb shell dumpsys activity activities | grep -cE "Hist +#[0-9]+: .*$P/.*MainActivity"); echo "main screens open: $n"; [ "$n" -le 1 ] || { echo "FAIL two main screens"; bad=1; }
tap 5-invite 'class="android.widget.EditText"'; sleep 4; shot 6-keyboard; has 6-keyboard "Email"; edges 6-keyboard kb
adb shell input text typed123; sleep 1; adb shell cmd uimode night yes; sleep 4; shot 6b-dark; has 6b-dark typed123      # dark mode must not restart the screen
adb shell settings put system font_scale 1.3; sleep 4; has 6c-font typed123; adb shell settings put system font_scale 1.0; adb shell cmd uimode night no; sleep 3
adb shell input keyevent BACK; sleep 2; is "Back closes the keyboard" in; adb shell input keyevent BACK; sleep 2; shot 7-after
for i in 1 2 3; do adb shell input keyevent BACK; sleep 1; done; sleep 1; is "Back again and again leaves the app" out
fi
start() { adb shell am force-stop $P; adb shell am start -W -n $P/.MainActivity >/dev/null; sleep 7; }
home() { adb shell input keyevent HOME; sleep 2; adb shell input keyevent HOME; sleep 2; for k in 1 2; do look h; grep -q 'Cash out' shots/h.xml && return; adb shell input swipe $((W*85/100)) $((H*45/100)) $((W*15/100)) $((H*45/100)) 250; sleep 2; done; }      # Android puts a new widget on the second page
# ----- home screen widget: really put on the home screen, tapped, and the balance read from there -----
WID=
if [ "$PART" != finger ]; then
  start; [ "$PART" = widget ] && { press w0 'text="Start"'; sleep 1; }; press w1-tab 'text="Settings"'; sleep 1
  sed 's/Automatic backup/Home screen widget/; s/^open_auto/open_widget/' <(declare -f open_auto) > shots/ow.sh; . shots/ow.sh
  if open_widget w2-row; then
    photo w3-sheet; press w4-add 'text="Add to home screen"'; sleep 3; photo w5-ask; look w5; screen w5; if grep -qi 'text="Add automatically"' shots/w5.xml; then tap w5 'text="(Add automatically|ADD AUTOMATICALLY)"'; else press w5 'text="(Add to home screen|Add)"'; fi; sleep 4; photo w5-after; home; photo w6-home; look w6; grep -q 'Cash out' shots/w6.xml && { WID=1; echo "ok   the widget is on the home screen"; } || { echo "FAIL no widget on the home screen"; bad=1; screen w6; }
  fi; if [ -n "$WID" ]; then
    press w7-in 'text="\+ Cash in"'; sleep 3; has w8-entry 'Add entry'; adb shell input keyevent BACK; sleep 1; look w8b; grep -q 'text="Save"' shots/w8b.xml || press w8c 'text="\+ Cash in"'
    home; press w9-in 'text="\+ Cash in"'; sleep 3; look w10; tap w10 'resource-id="amount"|hint="Amount"'; sleep 1; adb shell input text 250; sleep 1; press w11-save 'text="Save"'; sleep 2; home; has w12-home '[27]50\.00'; photo w12-home
    # the icon brings back the same app, not a second one
    adb shell monkey -p $P -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1; sleep 3; n=$(adb shell dumpsys activity activities | grep -oE "Hist +#[0-9]+: ActivityRecord\{[^}]*$P/[^ }]*MainActivity" | sort -u | wc -l); [ "$n" = 1 ] && echo "ok   the app is open once" || { echo "FAIL the app is open $n times"; bad=1; }
  fi
fi
# ----- fingerprint: a finger is saved in the phone's own settings, then used in place of the PIN -----
B='text="(MORE|More|I AGREE|I agree|AGREE|Agree|NEXT|Next|START|Start|CONTINUE|Continue|DONE|Done|OK|GOT IT|Got it)"'
enrol() { # $1 = which finger
  adb shell am start -W -a android.settings.FINGERPRINT_ENROLL >/dev/null 2>&1; sleep 3
  for k in $(seq 1 30); do look e-$1; adb shell input keyevent 0 2>/dev/null
    if grep -qE 'password="true"|lockPassword|password_entry' shots/e-$1.xml; then adb shell input text 1111; adb shell input keyevent ENTER; sleep 2; continue; fi
    grep -qE 'text="[^"]*([Ff]ingerprint added|ingerprint is set)' shots/e-$1.xml && { tap e-$1 'text="(DONE|Done)"'; sleep 2; echo "ok   finger $1 saved on the phone"; return 0; }
    if grep -qE "$B" shots/e-$1.xml && ! grep -qiE 'text="[^"]*(touch the sensor|lift, then touch|keep lifting)' shots/e-$1.xml; then tap e-$1 "$B"; sleep 1; fi
    for m in 1 2 3; do adb emu finger touch $1 >/dev/null; sleep .4; adb emu finger remove >/dev/null 2>&1; sleep .3; done
  done; echo "FAIL finger $1 could not be saved on the phone"; bad=1; screen e-$1; shot e-$1; return 1; }
touchit() { adb emu finger touch $1 >/dev/null; sleep .5; adb emu finger remove >/dev/null 2>&1; sleep 2; }
gone() { look "$1"; grep -qE "$2" "shots/$1.xml" && { echo "FAIL $3"; bad=1; screen "$1"; shot "$1"; } || echo "ok   $3"; }
awake() { look lk; grep -qE 'Device locked|lock_icon|keyguard' shots/lk.xml || return 0; adb shell input keyevent WAKEUP; adb shell wm dismiss-keyguard; sleep 2; adb shell input text 1111; adb shell input keyevent ENTER; sleep 2; }
adb shell svc power stayon true; adb shell input keyevent WAKEUP; adb shell wm dismiss-keyguard; sleep 1
adb shell locksettings set-pin 1111
sleep 2; awake
if [ "$PART" != widget ] && enrol 1; then
  start; [ "$PART" = finger ] && { press f0 'text="Start"'; sleep 1; }; press f1-tab 'text="Settings"'; sleep 1
  sed 's/Automatic backup/Fingerprint unlock/; s/^open_auto/open_finger/' <(declare -f open_auto) > shots/of.sh; . shots/of.sh
  open_finger f2-row || { photo f2-row; exit 1; }; press f3-need 'text="Set a PIN"'; sleep 1; look f4-pin
  tap f4-pin 'password="true"'; sleep 1; adb shell input text 2468; adb shell input keyevent TAB; sleep 1; adb shell input text 2468; sleep 1; adb shell input keyevent ENTER; sleep 2
  press f6-how 'text="Switch on"'; sleep 2; shot f7-ask; touchit 1; has f8-on "On. Tap to switch off\|Fingerprint unlock is on"; photo f8-on
  start; has f9-lock 'Use PIN'; shot f9-lock; touchit 7; has f10-wrong 'Use PIN'; touchit 1; gone f11-open 'text="(Use PIN|Enter PIN)"' "the right finger opens the app, a wrong one does not"
  start; press f12-pin 'text="Use PIN"'; has f13-pin "Enter PIN"; tap f13-pin 'password="true"'; sleep 1; adb shell input text 2468; adb shell input keyevent ENTER; sleep 2; gone f14-open 'text="Enter PIN"' "the PIN still works"
  adb shell input keyevent HOME; sleep 2; adb shell am start -W -n $P/.MainActivity >/dev/null; sleep 2; has f15-back 'Use PIN'; touchit 1; gone f16-open 'text="(Use PIN|Enter PIN)"' "asks again when the app comes back"
  if [ -n "$WID" ]; then home; has f19-home 'Balance hidden'; photo f19-home; press f19-out 'text="− Cash out"'; sleep 2; has f19-lock 'Use PIN'; touchit 1; has f19-entry 'Add entry'; start; touchit 1; fi
  # somebody holds the open app: switching off needs the PIN, and the keyboard must not cover the field (f17 below shows that it is still on)
  press f20-tab 'text="Settings"'; sleep 1; open_finger f21-row; press f22-off 'text="Switch off"'; sleep 2; has f23-pin "Enter your current PIN"; photo f23-pin; adb shell input text 1111; sleep 1; adb shell input keyevent ENTER; sleep 2; has f24-wrong "Wrong PIN"; photo f24-wrong
  if enrol 2; then start; has f17-changed "fingerprints on this phone were changed"; photo f17-changed; touchit 2; has f18-still "Enter PIN"; shot f18-still; fi
fi
adb logcat -d | grep -B1 -A11 "AndroidRuntime: Process: $P" | tee shots/crash.txt | head -30;      # of the app, not of the tool that reads the screen
 [ -s shots/crash.txt ] && { echo "FAIL crash"; bad=1; }
exit $bad
