#!/usr/bin/env node
const { command, argv } = require('paparam')
const fs = require('fs')
const pkg = require('./package')
const PearCI = require('.')

const cmd = command(pkg.name, pkg.command, async function (cmd) {
  if (cmd.flags.version) return console.log(`v${pkg.version}`)

  let { primaryKey, name, snapshot, target, storage, dryRun, output, minPeers } = cmd.flags

  if (!primaryKey) throw new Error('--primary-key flag is required')
  if (!name) throw new Error('--name flag is required')
  if (!snapshot) throw new Error('--snapshot flag is required')
  if (!target) throw new Error('--target flag is required')
  if (!storage) throw new Error('--storage flag is required')

  primaryKey = Buffer.from(primaryKey, 'hex')

  const pearCI = new PearCI(primaryKey, name, snapshot, target, storage, dryRun, { minPeers })

  pearCI.on('connection', (c) => {
    console.log('peer connected', c.remotePublicKey.toString('hex'))
  })

  pearCI.on('disconnection', (c) => {
    console.log('peer disconnected', c.remotePublicKey.toString('hex'))
  })

  pearCI.on('diff', (diff) => {
    console.log(diff)
  })

  pearCI.on('syncing', ({ key, length }) => {
    console.log('syncing', key, 'to length', length)
  })

  pearCI.on('synced', () => {
    console.log('all remote peers synced')
  })

  pearCI.on('mirrored', () => {
    console.log('waiting synced remote peers for key ', pearCI.drive.core.id)
  })

  await pearCI.ready()
  console.log('swarm public key', pearCI.swarm.keyPair.publicKey.toString('hex'))
  console.log('dht public key', pearCI.swarm.dht.defaultKeyPair.publicKey.toString('hex'))
  console.log('starting stage for key ', pearCI.drive.core.id)

  const result = await pearCI.stage()

  if (output) {
    await fs.promises.writeFile(output, JSON.stringify(result, null, 2) + '\n')
  }
})

cmd.parse(argv().length === 0 ? ['--help'] : argv())
