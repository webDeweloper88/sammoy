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
