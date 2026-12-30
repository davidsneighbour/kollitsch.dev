---
fmContentType: blog
title: "The appendix of my Linux workstation"
description: "An Ubuntu kernel update stopped my workstation from booting. How I disabled kernel crash dumps, restored normal startup and kept a fallback kernel."
summary: "After a kernel update, my Ubuntu workstation hung at startup while generating a crash dump image. This post traces the hang through the journal, tests a boot without the service, turns off crash dumps persistently, and keeps a known-good kernel as a fallback."
date: 2026-12-31
tags:
  - linux
  - ubuntu
  - kernel
  - troubleshooting
---

Just before Christmas, my Ubuntu workstation decided that preparing for a potential crash was more important than starting in the first place.

Anansi, my current workstation, runs Ubuntu 26.10. An otherwise unremarkable kernel update through `apt upgrade` turned the next reboot into a rather prolonged staring contest with a startup message. The kernel crash dump service was starting. And starting. Six minutes later, it was still starting.

Selecting the older kernel, `7.3.0-15-generic`, from the GRUB (the GNU bootloader) menu brought me back to my desktop. Another kernel update arrived, but `7.3.0-27-generic` exhibited the same behaviour.

At least I knew that the computer still worked. What a useful distinction.

## Looking at the wrong end of the problem

From a session running the older kernel, I looked at the journal of the failed boot. First, I identified the relevant boot:

```bash
journalctl --list-boots
```

Then I inspected the messages from the crash dump service and the wider boot process, adjusting the boot index to match the failed attempt:

```bash
sudo journalctl --boot=-1 --unit=kdump-tools.service --no-pager
sudo journalctl --boot=-1 --no-pager --output=short-monotonic |
  grep -Ei 'nvme|timeout|kdump|dracut|I/O error|ext4|timed out'
```

The interesting line was:

```text
kdump-tools: Generating /var/lib/kdump/initrd.img-7.3.0-27-generic (dracut)
```

There was also a warning about the NVMe drive not providing a UUID and falling back to an older namespace identifier. That looked suspicious, especially because it appeared at roughly the same point in successive boots.

However, the more detailed logs told a different story. The root filesystem had mounted successfully after about two seconds and was mounted read/write shortly afterwards. My separate home drive was mounted after four seconds. Even the rather leisurely external storage drive was ready after twenty seconds, before `kdump` began generating its image.

Both `/boot` and `/var/lib/kdump` were on the root filesystem, with plenty of free space. The NVMe warning did not establish that a partition was missing.

I also found [Ubuntu bug #2171438](https://bugs.launchpad.net/bugs/2171438), where another user described a similar problem involving crash dump image generation and storage I/O during early boot. Whether my machine was affected by the same underlying kernel bug remained an open question.

## A boot without `kdump`

Rather than permanently disabling anything on suspicion alone, I made a temporary change in GRUB:

1. Select "Advanced options for Ubuntu" in the boot menu.
2. Highlight the newer kernel's normal boot entry, without pressing Enter.
3. Press `e` to edit the entry.
4. Locate the line starting with `linux`.
5. Move to the end of that line and append a space followed by:

   ```text
   systemd.mask=kdump-tools.service
   ```

6. Press `Ctrl+X` or `F10` to boot.

The [systemd debug generator](https://www.freedesktop.org/software/systemd/man/latest/systemd-debug-generator.html) makes this a one-boot experiment. The service is prevented from starting for that session, and the next ordinary reboot uses the original GRUB configuration.

Anansi started.

```bash
uname -r
systemctl status kdump-tools.service --no-pager
```

The kernel was `7.3.0-27-generic`, and the service was masked and inactive. My normal desktop session worked without any apparent issues.

This did not prove that the kernel had no bugs. It did establish that skipping this particular service was sufficient to get my workstation running again.

## What exactly did I disable?

`kdump` is a Linux kernel crash dump mechanism. When the running kernel encounters a fatal error, there may be little reason to trust it to save useful diagnostic information about its own demise.

`kdump` prepares a second kernel, a minimal environment and a reserved region of memory for that occasion. The second kernel can take over following a kernel panic and save the memory of the crashed kernel to storage. Developers and system administrators can then examine the dump to work out what went wrong.

On Ubuntu, `kdump-tools` handles the configuration and preparation of that environment. In my case, the preparation was hanging during the generation of its initial RAM filesystem by `dracut`.

Disabling `kdump` does not disable the running kernel's ability to manage memory, run applications or use the filesystem. Nor does it disable ordinary system logging or necessarily prevent application crash reports. What I lose is the automatic collection of the kernel's memory when it panics, which can be particularly valuable when investigating low-level failures that leave little behind in the journal.

That is a useful feature. It just isn't a feature my workstation needs to perform its everyday duties.

## Linux's little appendix

I am tempted to think of `kdump` as the appendix of my Linux workstation.

The comparison is not entirely fair to either of them. I am not claiming that the human appendix has no function, and `kdump` has a very well-defined purpose. But both make for an illustration of the difference between something having a purpose and something being indispensable to everyday life.

If I were responsible for a production server suffering from unexplained kernel panics, I would want every bit of diagnostic information I could get. I would be considerably less inclined to switch `kdump` off on that machine.

On Anansi, however, I write software, run development tools, maintain websites and occasionally do things that have nothing to do with computers. None of those tasks depends on having a kernel memory dump available after a panic.

The irony of a crash diagnostic facility preventing the computer from starting was not lost on me. I would rather have a working computer that cannot always tell me exactly why it crashed than a computer that never reaches the point where I can use it.

And unlike an appendix, I can put `kdump` back without surgery.

## Making the workaround persistent

Ubuntu documents a supported way to [disable kernel crash dumps](https://ubuntu.com/server/docs/how-to/software/kernel-crash-dump/). I edited the configuration file:

```bash
sudoedit /etc/default/kdump-tools
```

And set:

```bash
USE_KDUMP=0
```

During troubleshooting I had also set GRUB to use the older kernel by default. I restored normal kernel selection in `/etc/default/grub`:

```bash
sudoedit /etc/default/grub
```

```bash
GRUB_DEFAULT=0
```

After regenerating the GRUB configuration, I rebooted normally:

```bash
sudo update-grub
sudo reboot
```

A final check confirmed the result:

```bash
uname -r
sudo kdump-config show
```

```text
7.3.0-27-generic
USE_KDUMP:        0
current state:   Not ready to kdump
```

The old crash dump image and its symbolic links were still there, but `kdump` was disabled. The `crashkernel` boot parameter may also continue to reserve memory until that configuration is changed separately. I did not optimise that part of the setup.

To keep my known-good fallback kernel available, I marked its installed image and modules as manually installed:

```bash
sudo apt-mark manual linux-image-7.3.0-15-generic
sudo apt-mark manual linux-modules-7.3.0-15-generic
```

If the corresponding `linux-modules-extra` package is installed, it is worth protecting that too. Substitute the actual working kernel version on your machine, and check the proposed removals with `apt autoremove --dry-run` before cleaning up old packages.

This is not the same as placing the kernel packages on hold. New kernel updates can still arrive and GRUB can still select the latest installed version. I simply want the old one to survive automatic package removal while I have reason to keep it around.

## What remains

I have not fixed the underlying problem with crash dump generation. I have disabled the part of my system that exposes it during startup. Once the issue is resolved, I can set `USE_KDUMP=1` again and check whether crash capture is ready after rebooting.

There is also a separate question about why my external storage drive needs to be mounted before so many other services can start. That is a job for another day.

For now, Ubuntu boots, my workstation works, and I still have a fallback kernel if the next update brings another surprise. Not every fix has to involve removing a package, patching the kernel or finding the ultimate explanation before getting back to work.
