#!/usr/bin/env node
const { spawn } = require('node:child_process')
const { join } = require('node:path')
const app = spawn(join(__dirname, 'MultiZIP.exe'), [], { detached: true, stdio: 'ignore' })
app.once('error', err => { console.error(err.message); process.exitCode = 1 })
app.unref()
