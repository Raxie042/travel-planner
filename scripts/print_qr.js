#!/usr/bin/env node
const qrcode = require('qrcode-terminal');

const text = process.argv.slice(2).join(' ') || 'https://travel-planner.app';

qrcode.generate(text, { small: true }, (q) => {
  console.log(q);
});
