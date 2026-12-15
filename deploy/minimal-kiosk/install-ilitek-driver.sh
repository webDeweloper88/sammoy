#!/bin/sh
# Restore the missing upstream multitouch driver for the Radxa A733 image.
set -eu
[ "$(id -u)" -eq 0 ] || { echo 'Run with sudo.' >&2; exit 1; }
kernel=$(uname -r)
[ "$kernel" = 5.15.147-21-a733 ] || { echo "Unsupported kernel: $kernel" >&2; exit 1; }
headers=/lib/modules/$kernel/build
[ -f "$headers/Makefile" ] || { echo 'Matching kernel headers are required.' >&2; exit 1; }
work=$(mktemp -d /tmp/labrix-ilitek.XXXXXX)
trap 'rm -rf "$work"' EXIT HUP INT TERM
base=https://raw.githubusercontent.com/gregkh/linux/v5.15.147/drivers/hid
curl -fsSL "$base/hid-multitouch.c" -o "$work/hid-multitouch.c"
curl -fsSL "$base/hid-ids.h" -o "$work/hid-ids.h"
(cd "$work" && printf '%s\n' \
 'dc76fc22996f838269e13d4db90d4dadb6a7efef005c7c7d98b6ef90e996ea42  hid-multitouch.c' \
 'a18d8455c46d6cf7f91f1ceef1803020519e249cd2efc39dded1ef6a2d986175  hid-ids.h' | sha256sum -c -)
printf 'obj-m += hid-multitouch.o\n' > "$work/Makefile"
make -C "$headers" M="$work" modules
case "$(modinfo -F vermagic "$work/hid-multitouch.ko")" in
 "$kernel "*) ;; *) echo 'Module/kernel mismatch.' >&2; exit 1;;
esac
install -D -m 0644 "$work/hid-multitouch.ko" "/lib/modules/$kernel/updates/labrix/hid-multitouch.ko"
depmod -a "$kernel"
modprobe hid_multitouch
printf 'hid-multitouch\n' > /etc/modules-load.d/labrix-touch.conf
for device in /sys/bus/hid/devices/*:222A:0001.*; do
 [ -d "$device" ] || continue
 driver=$(basename "$(readlink -f "$device/driver")")
 [ "$driver" = hid-generic ] || continue
 name=$(basename "$device")
 printf '%s' "$name" > /sys/bus/hid/drivers/hid-generic/unbind
 if ! printf '%s' "$name" > /sys/bus/hid/drivers/hid-multitouch/bind; then
  printf '%s' "$name" > /sys/bus/hid/drivers/hid-generic/bind
  exit 1
 fi
done
echo 'Multitouch driver installed. Restart the kiosk browser after checking the touchscreen.'
