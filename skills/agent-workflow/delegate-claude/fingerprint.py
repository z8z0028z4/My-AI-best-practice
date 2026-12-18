#!/usr/bin/env python3
"""Fingerprint paths before and after a delegate run.

Usage: python3 fingerprint.py <path> [<path> ...] > <outdir>/fp-before.txt
Run it again after the run and diff the two files. Compare only when both
runs exited 0: on any error (a missing path, a directory it cannot list, a
file it cannot read) it reports the error on stderr and exits 1, because an
incomplete fingerprint could hide a change.

For every entry under each path, including untracked and ignored files and
empty directories, it prints the type, mode and a content hash (the target for
symlinks). It skips .git directories, whose index changes on ordinary reads,
and prints every git ref and HEAD instead, which covers commits, branches,
stashes and tags. Large trees take a while.
"""
import hashlib
import os
import stat
import subprocess
import sys

errors = []


def entry(p):
    st = os.lstat(p)
    if stat.S_ISLNK(st.st_mode):
        return f"{p}\tlink\t{os.readlink(p)}"
    if stat.S_ISDIR(st.st_mode):
        return f"{p}\tdir\t{oct(st.st_mode)}"
    if stat.S_ISREG(st.st_mode):
        h = hashlib.sha256()
        try:
            with open(p, "rb") as f:
                for chunk in iter(lambda: f.read(1 << 20), b""):
                    h.update(chunk)
        except OSError as e:
            errors.append(f"cannot read {p}: {e.strerror}")
            return f"{p}\tfile\t{oct(st.st_mode)}\tunreadable"
        return f"{p}\tfile\t{oct(st.st_mode)}\t{h.hexdigest()}"
    return f"{p}\tother\t{oct(st.st_mode)}"


def walk(root):
    if os.path.islink(root) or not os.path.isdir(root):
        yield entry(root)
        return
    for d, dirs, names in os.walk(root, onerror=lambda e: errors.append(f"cannot list {e.filename}: {e.strerror}")):
        keep = []
        for name in sorted(dirs):
            if name == ".git":
                continue
            if os.path.islink(os.path.join(d, name)):
                names.append(name)
            else:
                keep.append(name)
        dirs[:] = keep
        yield entry(d)
        for name in sorted(names):
            yield entry(os.path.join(d, name))


def git_state(root):
    if not os.path.isdir(root):
        return

    def git(*args):
        r = subprocess.run(["git", "-C", root, *args], capture_output=True, text=True)
        return r.stdout.strip() if r.returncode == 0 else None

    if git("rev-parse", "--is-inside-work-tree") != "true":
        return
    yield f"{root}\tgit HEAD\t{git('rev-parse', 'HEAD')} {git('symbolic-ref', '-q', 'HEAD') or 'detached'}"
    refs = git("for-each-ref", "--format=%(refname) %(objectname)")
    if refs is None:
        errors.append(f"cannot list git refs in {root}")
        return
    for line in refs.splitlines():
        yield f"{root}\tgit ref\t{line}"


def main(paths):
    if not paths:
        sys.exit(__doc__)
    for root in paths:
        root = os.path.abspath(root)
        if not os.path.lexists(root):
            errors.append(f"missing path {root}")
            continue
        for line in walk(root):
            print(line)
        for line in git_state(root):
            print(line)
    for e in errors:
        print(f"fingerprint: {e}", file=sys.stderr)
    sys.exit(1 if errors else 0)


if __name__ == "__main__":
    main(sys.argv[1:])
