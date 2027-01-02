---
fmContentType: blog
title: "Fixing a missing GSettings enum during Ubuntu APT upgrades"
description: "APT kept reporting an undefined GSettings enum in Font Viewer's schema. How I traced it to a packaging bug, fixed it, and where the real fix landed."
date: 2027-01-02
tags:
  - linux
  - ubuntu
  - apt
  - troubleshooting
cover:
  src: postimages/postimage-for-fixing-a-missing-gsettings-enum-during-ubuntu-apt-upgrades.jpg
  type: image
  title: "Photo by [Rodney Truitt Jr](https://unsplash.com/@rodneytruittjr) on [Unsplash](https://unsplash.com/photos/gray-metal-bits-jrOKCLPMad4)"
  alt: "Close-up of a pale tray with round compartments that hold small pieces of dark metal type, some of them only partly filled"
---

Every now and then, an Ubuntu update prints an error that looks concerning but doesn't stop anything. The packages install, the dependencies are fine, and the system keeps working. Then the same error returns with the next upgrade.

I recently had one of those, involving Font Manager and GLib. One installed package referred to a GSettings enumeration that is defined in another package, and I didn't have that one.

## The recurring error

During otherwise uneventful upgrades, this message kept appearing in the output:

<!-- vale DNBWriting.proselint-SentenceSpacingMixed = NO -->

```bash
sudo apt upgrade
```

```text
Processing triggers for libglib2.0-0t64:amd64 (2.88.0-1ubuntu0.1)…
/usr/share/glib-2.0/schemas/com.github.FontManager.FontViewer.gschema.xml:82:1  
Error on line 82 char 1: <enum id='com.github.FontManager.FontManager.PreviewPageMode'> not (yet) defined..  
This entire file has been ignored.
```

<!-- vale DNBWriting.proselint-SentenceSpacingMixed = YES -->

The upgrade itself completed. There were no broken dependencies, no failed installations, and no obvious problems with any application.

The error appeared while APT was processing GLib's package triggers. Nothing related to Font Manager was being installed at that point, so the updated package wasn't the one responsible.

## Understanding the error

GNOME applications use [GSettings](https://docs.gtk.org/gio/class.Settings.html) to store their preferences. XML schema files describe which settings exist, which type they have, and what their defaults are. Packages install these files in:

```text
/usr/share/glib-2.0/schemas/
```

GLib doesn't read the XML at runtime. [`glib-compile-schemas`](https://manpages.ubuntu.com/manpages/resolute/en/man1/glib-compile-schemas.1.html) compiles all files in that directory into a single binary file, `gschemas.compiled`. On Debian and Ubuntu, a trigger of the GLib package does this whenever a package adds, changes, or removes a schema there. All schemas are compiled again each time, so one broken schema shows up in upgrades that have nothing to do with it.

In my case, the problematic file was `com.github.FontManager.FontViewer.gschema.xml`. One of its settings uses an enumeration, a fixed list of allowed values, called `PreviewPageMode`. GLib couldn't find that enumeration and ignored the entire Font Viewer schema.

So was the name wrong, was the definition missing, or did it belong to another package?

## Finding the missing definition

I searched all installed schemas for the enumeration, which returned a single line:

```bash
grep -Rn 'PreviewPageMode' /usr/share/glib-2.0/schemas/
```

```text
/usr/share/glib-2.0/schemas/com.github.FontManager.FontViewer.gschema.xml:81:        <key name="preview-mode" enum="com.github.FontManager.FontManager.PreviewPageMode">
```

That's the reference that caused the error. Nothing on my system defined the enumeration.

The setting itself looked perfectly reasonable:

```xml
<key name="preview-mode" enum="com.github.FontManager.FontManager.PreviewPageMode">
    <summary>Preview Mode</summary>
    <description>Possible modes are Preview, Waterfall and Lorem Ipsum.</description>
    <default>"waterfall"</default>
</key>
```

The name gives a hint, though: the file belongs to `FontManager.FontViewer`, but the enumeration belongs to `FontManager.FontManager`.

## Checking the installed packages

Next, I checked which package owned the schema:

```bash
dpkg -S /usr/share/glib-2.0/schemas/com.github.FontManager.FontViewer.gschema.xml
```

```text
font-viewer: /usr/share/glib-2.0/schemas/com.github.FontManager.FontViewer.gschema.xml
```

Then I looked for the related Font Manager packages:

```bash
dpkg -l '*font-manager*'
```

```text
un  font-manager                <none>        <none>
ii  font-manager-common:amd64   0.9.4-3build1
ii  nautilus-font-manager:amd64 0.9.4-3build1
```

`ii` marks an installed package, and `un` one that isn't installed. The shared files and the extension for the Nautilus file manager were there, and so was Font Viewer, as `dpkg -S` had just confirmed. The main Font Manager application wasn't.

So the enumeration was probably defined in the application I didn't have.

## Installing the missing package

Rather than editing the XML file, I installed Font Manager:

```bash
sudo apt install font-manager
```

The installation completed, and this time GLib processed its triggers without complaint.

To be sure, I compiled the schemas again by hand. The trigger had already done this, so you can skip it:

```bash
sudo glib-compile-schemas /usr/share/glib-2.0/schemas/
```

No errors. Then I repeated the original search:

```bash
grep -Rn 'PreviewPageMode' /usr/share/glib-2.0/schemas/
```

```text
/usr/share/glib-2.0/schemas/com.github.FontManager.FontViewer.gschema.xml:81:        <key name="preview-mode" enum="com.github.FontManager.FontManager.PreviewPageMode">
/usr/share/glib-2.0/schemas/com.github.FontManager.FontManager.gschema.xml:43:    <enum id="com.github.FontManager.FontManager.PreviewPageMode">
/usr/share/glib-2.0/schemas/com.github.FontManager.FontManager.gschema.xml:184:        <key name="preview-mode" enum="com.github.FontManager.FontManager.PreviewPageMode">
```

Font Manager had added `com.github.FontManager.FontManager.gschema.xml`, and line 43 of that file defines the enumeration.

## What was actually wrong?

This is a packaging bug. The dependencies show how it happens:

```bash
apt-cache depends font-viewer nautilus-font-manager
```

In version `0.9.4-3build1`, the version in Ubuntu 26.04, `nautilus-font-manager` depends on `font-viewer`, and `font-viewer` depends on `font-manager-common`. None of them depends on `font-manager`, the only package that contains the definition. Anyone who installs the Nautilus extension or Font Viewer without the main application gets an incomplete schema, and APT considers everything to be in order.

The same error was reported in September 2025 as [Debian bug #1115163](https://bugs.debian.org/cgi-bin/bugreport.cgi?bug=1115163). Version `0.9.4-5` fixed it in October 2026 by moving the Font Manager schema into `font-manager-common`, which Font Viewer already requires.

As of January 2027, that fix has reached [the development version of Ubuntu 27.04](https://launchpad.net/ubuntu/+source/font-manager), but not 26.04 or 26.10. On those releases, you have two options:

1. Install `font-manager`, as I did.
2. Remove `font-viewer` if you don't need it. This also removes `nautilus-font-manager`, which depends on it.

Ignoring the message is mostly harmless. Going by the source code of version 0.9.4, Font Viewer still starts without its schema, but it can't save its settings.

## The takeaway

An error while APT processes triggers doesn't necessarily come from the package that is being updated. Here, unrelated updates kept exposing an old problem in another application's schema.

The steps that led to the cause work for similar schema errors:

1. Search the installed schemas for the missing name.
2. Find out which package owns the file with the error.
3. Check which related packages are installed, and which aren't.
4. Install the package with the missing definition.
5. Check that the error is gone.
6. Search the bug tracker of the distribution for the message.

If the bug is already known, starting with the last step can save you the other five.
