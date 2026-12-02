# Contributing to A Creative Odyssey

Thank you for helping! This is a free course for learning Ancient Greek through Homer's *Odyssey*, and it grows with its learners.

## The easiest way to help: fix the Greek or the English

Found a typo, a wrong accent, a mistranslation or a doubtful word origin? Any of these helps:

- **Open an issue** on GitHub saying what's wrong and where (lesson number, the word or line).
- **Email** moroni.art.motta@gmail.com if you don't use GitHub.
- **Post in the Agora** on https://acreativeodyssey.com.

If you'd like to fix it yourself, the content is plain text:

| What | Where |
|---|---|
| Lessons, readings, vocabulary, exercises, test | `content/greek-module-1-spec.md` |
| Word origins and English derivatives (dictionary) | `content/dictionary-origins.yaml` |

Edit the file, then run `ruby tools/build_content.rb` to regenerate the lesson data, and open a pull request. Please say which
source you checked (a lexicon such as LSJ or Beekes, a grammar, a commentary) for anything that isn't a simple typo.

By contributing content you agree to license it under CC BY-SA 4.0 (see `content/LICENSE.md`); code contributions are under the
MIT License (see `LICENSE`).

## Code

The stack is a Go backend (`backend/`) and a React + TypeScript frontend (`frontend/`). See `README.md` for how to run it.

Before opening a pull request:

```bash
cd backend && go vet ./... && go test ./...
```

```bash
cd frontend && npm run typecheck && npm test
```

Keep changes small and focused, and describe what you tested.

## Security

If you find a security problem (for example a way into someone else's account), please **don't** open a public issue. Email
moroni.art.motta@gmail.com instead, and I'll fix it as quickly as I can.

## Be kind

The Agora rule applies here too: practise ξενία, be a gracious host to newcomers. No question is too small.
