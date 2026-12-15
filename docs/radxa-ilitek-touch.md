# Radxa A733: ILITEK input investigation, 2026-12-15

On `.7`, kernel `5.15.147-21-a733` had `CONFIG_HID_MULTITOUCH` disabled.
The ILITEK `222a:0001`, HID group `0004`, was bound to `hid-generic` and
reported no direct-touch input property. The matching upstream 5.15.147
`hid-multitouch` module was built against the installed matching kernel headers,
loaded, and configured in `/etc/modules-load.d/labrix-touch.conf`.
The device now exposes `INPUT_PROP_DIRECT` and 10 contact slots.

Reproduce the driver installation on this exact kernel:

```sh
sudo /opt/sammoy/sammoy2/deploy/minimal-kiosk/install-ilitek-driver.sh
```

The script verifies pinned source hashes and module vermagic. It changes the
kernel module installation and the touch device binding, not application data.
It does not restart the kiosk or any wash service. Other kernels need their
matching built-in/module driver; do not copy this binary across kernel versions.

## Remaining physical input issue

Installing the missing driver did **not** by itself resolve this incident.
Without a finger on the screen, the input layer continued to report one held
contact. An ILITEK-only USB reset and a kiosk-only browser restart did not clear it.

To distinguish driver decoding from controller output, the USB HID interface was
temporarily detached from `usbhid`; five input interrupt packets were decoded
using the device's own HID report descriptor. All five report-ID 4 packets
contained first-contact `Tip Switch = 1` and `Contact Count = 1`. Coordinates and
PINs were not logged. The USB interface was rebound to `usbhid` afterwards, with
`hid-multitouch` handling the HID device.

The controller itself is therefore reporting a held contact; the precise cause
(controller state, panel, pressure, contamination, power or grounding) is not yet
established. Next: remove touch-controller power, reconnect with no fingers or
objects touching the panel, and verify zero active contacts before retesting
three successive NFC sign-ins. Do not mark the hardware issue resolved until
those checks pass. A host reboot alone is not evidence of a permanent fix.

Source: https://github.com/gregkh/linux/tree/v5.15.147/drivers/hid

## Follow-up after physically reconnecting touch USB

After the user unplugged/reconnected the USB touch cable, five idle checks found
zero active contacts, `BTN_TOUCH = 0`, and `hid-multitouch` bound correctly.
Repeated physical NFC entry still exposed a separate sign-in-button issue, while
the Return-to-wash button remained responsive. The temporary custom pointer-up
handling and `touch-action: none` on Sign in were removed; Sign in now uses native
HTML form submission with the existing PIN validation and in-flight request guard.

Five repeated form entries on the actual kiosk Chromium passed with CDP-generated
touches and all authentication POSTs intercepted by the test. No actual PIN guesses
or authentication attempts were sent to the engine. This does not establish that
repeated physical-touch sign-ins are fixed; user verification remains required.
Temporary loopback browser debugging was removed after this test.

## Reproduced missing fourth digit

After the fixed PIN panel was deployed, physical entry could stop at `123`.
The latest kernel checks showed released contacts when idle; the page trace
included primary/non-primary overlapping contacts on the keypad. A browser test
reproduced exactly `123` instead of `1234` when a second contact appeared during
the fourth press. Chrome delivered pointer events but suppressed its generated
click. This is independent of the previously missing kernel module.

PIN-page controls now activate on the primary pointer's release inside the
original control. Secondary contacts do not activate controls; generated clicks
are deduplicated, and ordinary mouse/keyboard activation remains supported.
Cancelled contacts and releases outside the original control do nothing.
The keypad/control areas disable native gesture interpretation while being
pressed. This handler is scoped to the PIN page, not machine output controls.

The browser regression now covers the formerly failing fourth digit, overlapping
contacts during Sign in, three repeated entries at portrait/landscape/mobile
sizes, cancellation, outside release, mouse/keyboard and network errors.
Repeated physical testing remains the acceptance check; the source of any extra
physical contacts (overlapping fingers, palm, controller or electrical noise) is
not established by these tests.
