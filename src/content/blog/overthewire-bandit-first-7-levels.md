# How I got through the first 7 levels of Bandit

I've been playing [OverTheWire Bandit](https://overthewire.org/wargames/bandit/) for a bit — it's honestly one of the best ways to get comfortable with the Linux terminal. Every level teaches one specific thing without burying you in noise. I solved the first 7 levels (Level 0 through 6) **offstream**; meaning stream off, a warm cup of tea next to me, and nobody watching me type `cat readme`. I'm planning to do the rest **live on stream**, partly so I learn as I go and partly so you get a good laugh out of it.

My YouTube channel is [youtube.com/@imcuft](https://youtube.com/@imcuft) — the rest of Bandit will be over there, so feel free to subscribe (otherwise I'll just be crying alone on Level 7, which would get pretty dramatic).

These are the exact notes I wrote down while playing offstream, dropped here as-is.

The passwords on the server rotate every now and then, so I'm leaving them out. The rule never changes anyway: the password for the next level is always sitting inside the current one.

Whenever a new command popped up in a level, I added a short note on what it actually does.

---

## Level 0 → 1

Nothing complicated here. Hop into the server, read the file, get out.

```bash
ssh bandit0@bandit.labs.overthewire.org -p 2220
```

Password: `bandit0` (this one is public)

Once you're in:

```bash
cat readme
```

Whatever prints to the screen is the password for the next level.

**What is `ssh`?**
It lets you connect to a remote machine straight from your terminal. Server address + username + port is all you need. `-p 2220` specifies the port, since Bandit doesn't use the default port 22.

**What is `cat`?**
It dumps the contents of a file straight onto your screen. The simplest way to read a file — usually the first command you reach for with text files.

---

## Level 1 → 2

Once you get to Level 1, there's a file in the home directory literally named `-`. On my first try I ran `cat -` and nothing happened — turns out it was sitting there waiting for keyboard input.

In Linux, `-` usually means "standard input", not a file.

The fix:

```bash
cat ./-
```

Prefixing it with `./` tells the shell "the file right here in this folder". Now the dash is treated as a filename.

**What is `./`?**
It means "the directory I'm currently standing in". Super handy when a file has a weird name (`-`, spaces, etc.) so the shell doesn't get confused.

---

## Level 2 → 3

This time the file is named: `spaces in this filename`

Because of the spaces, the terminal thinks you're passing four separate arguments. Wrap it in quotes:

```bash
cat "spaces in this filename"
```

You could also escape every space with `\`, though quotes are a lot less annoying to type.

**When do quotes / `\` matter?**
Whenever a file or folder name has spaces, dashes, or special characters, you use them so the shell doesn't misread the name. In day-to-day use, quotes are usually all you need.

---

## Level 3 → 4

The hint says there's a hidden file inside the `inhere` folder.

```bash
cd inhere
ls -la
```

You'll spot something called `.hidden` in the output. Files starting with a dot don't show up with a plain `ls`.

```bash
cat .hidden
```

Done.

**What is `cd`?**
Changes your current directory. `cd inhere` = step into the `inhere` folder.

**What is `ls -la`?**
`ls` lists files. `-l` gives you the detailed view, and `-a` includes hidden files (anything starting with `.`). Whenever you want to see what's *actually* inside a folder, type `ls -la`.

---

## Level 4 → 5

Inside `inhere` there's a whole pile of files. I checked a bunch of them and most were unreadable binary gibberish. The hint says "human-readable" — meaning find the one file a person can actually read.

```bash
cd inhere
file ./*
```

`file` tells you what kind of file each entry is. Find the one that says `ASCII text`, then read it:

```bash
cat ./-file07
```

Your filename might be different (something other than `-file07`) — the only thing that matters is whichever one `file` flags as ASCII.

**What is `file`?**
It guesses a file's type — text, binary, image, whatever. You use it to check "is this even readable?" before opening anything. Really useful when you're hunting for a single text file buried among dozens of others.

---

## Level 5 → 6

This level takes one more step. The file we're looking for is:

- 1033 bytes
- human-readable
- not executable

First, I narrow it down with `find`:

```bash
find . -type f -size 1033c ! -executable
```

Then I check which one is actually text:

```bash
find . -type f -size 1033c ! -executable -exec file {} \;
```

Read whichever comes back as ASCII with `cat`. On my run the path was something like `./maybehere07/.file2`, yours might differ — trust whatever `find` gives you.

**What is `find`?**
It searches for files. Not just by name — you can filter by size, owner, permissions, type, all of it. It's the answer to "where is the file with these exact traits in this folder (or on this disk)?".

Quick breakdown of the flags I used:

- `.` → start searching from here
- `-type f` → files only
- `-size 1033c` → exactly 1033 bytes (`c` = bytes)
- `! -executable` → not executable
- `-exec file {} \;` → run `file` on every match

---

## Level 6 → 7

We're no longer just looking in the home directory — now we're searching the entire system. The file belongs to user `bandit7`, group `bandit6`, and is 33 bytes.

```bash
find / -user bandit7 -group bandit6 -size 33c -type f 2>/dev/null
```

At first my terminal was flooded with permission errors. `2>/dev/null` silenced all of that.

I read the path it returned with `cat` — it's usually sitting somewhere like `/var/lib/dpkg/info/bandit7.password`.

**What is `2>/dev/null`?**
It throws error messages into the void. Searching under `/` spits out hundreds of "permission denied" lines; adding this hides the noise so you only see real matches. Pretty much standard practice for system-wide `find` commands.

---

## Wrapping up

To recap 0 through 6: connected with `ssh`, read files with `cat`, handled weird filenames using `./` and quotes, spotted hidden files with `ls -la`, picked out the right file with `file`, and searched through the clutter with `find`.

If you ever get stuck, check the manual pages for commands like `man find` or `man ls` — Bandit is built to get you into that habit anyway.

Level 7 and beyond will probably happen [on stream](https://youtube.com/@imcuft) — if you drop by, you won't even have to type `man find`, we'll figure it out together in chat.

Catch you later, take care.
