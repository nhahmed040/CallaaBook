#!/bin/bash
# Runs inside the virtual phone job (.github/workflows/phone-test.yml): start, Back button, invite link, keyboard. Leaves pictures in shots/.
set -u
P=com.nhahmed.cashbook; mkdir -p shots; bad=0
shot() { adb exec-out screencap -p > "shots/$1.png"; }
front() { adb shell dumpsys activity activities | grep -E "topResumedActivity|mResumedActivity|ResumedActivity:" | head -1; }
is() { if front | grep -q "$P"; then r=in; else r=out; fi; if [ "$r" = "$2" ]; then echo "ok   $1"; else echo "FAIL $1: $(front)"; bad=1; fi; }
has() { adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1; adb shell cat /sdcard/u.xml > "shots/$1.xml"; if grep -q "$2" "shots/$1.xml"; then echo "ok   $1: $2"; else echo "FAIL $1: no '$2'"; bad=1; fi; }
tap() { python3 - "shots/$1.xml" "$2" <<'PY' | xargs -r adb shell input tap
import re,sys
for n in re.findall(r'<node [^>]*>',open(sys.argv[1]).read()):
    if re.search(sys.argv[2],n):
        a=list(map(int,re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"',n).groups())); print((a[0]+a[2])//2,(a[1]+a[3])//2); break
PY
}
adb install -r CallaaBook.apk && adb logcat -c
adb shell pm grant $P android.permission.POST_NOTIFICATIONS 2>/dev/null
adb shell am start -W -n $P/.MainActivity; sleep 12; shot 1-start; has 1-start CallaaBook; is "starts" in
adb shell input keyevent BACK; sleep 2                                             # closes the first-time guide, or asks to press again
adb shell am start -W -n $P/.MainActivity; sleep 2; is "one Back stays in the app" in; shot 2-back; has 2-back Main
tap 2-back 'text="[^"]*Main'; sleep 2; shot 3-book; has 3-book "Net balance"
adb shell input keyevent BACK; sleep 2; is "Back from a book stays in the app" in; shot 4-books; has 4-books Main
adb shell am start -W -a android.intent.action.VIEW -c android.intent.category.BROWSABLE -d "callaabook://join/sbabcdefgh1234.EABCDEFG/Shop"; sleep 5; is "invite link opens the app" in; shot 5-invite; has 5-invite "Email"
n=$(adb shell dumpsys activity activities | grep -cE "Hist +#[0-9]+: .*$P/.*MainActivity"); echo "main screens open: $n"; [ "$n" -le 1 ] || { echo "FAIL two main screens"; bad=1; }
tap 5-invite 'class="android.widget.EditText"'; sleep 4; shot 6-keyboard; has 6-keyboard "Email"
adb shell input keyevent BACK; sleep 2; is "Back closes the keyboard" in; adb shell input keyevent BACK; sleep 2; shot 7-after
for i in 1 2 3; do adb shell input keyevent BACK; sleep 1; done; sleep 1; is "Back again and again leaves the app" out
adb logcat -d | grep -A12 "FATAL EXCEPTION" | tee shots/crash.txt | head -30; [ -s shots/crash.txt ] && { echo "FAIL crash"; bad=1; }
exit $bad
