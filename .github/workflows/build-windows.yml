name: Build Windows EXE

on:
  workflow_dispatch:
  push:
    paths:
      - "package.json"
      - "main.js"
      - ".github/workflows/build-windows.yml"

jobs:
  build:
    runs-on: windows-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - run: npm install
      - run: npm run dist
      - uses: actions/upload-artifact@v4
        with:
          name: KADAM-DIGITAL-Windows-EXE
          path: dist/*.exe
