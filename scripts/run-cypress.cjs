const { spawn } = require('node:child_process')
const path = require('node:path')

const args = process.argv.slice(2)
const cypressPackageJson = require.resolve('cypress/package.json')
const cypressBin = path.join(path.dirname(cypressPackageJson), 'bin', 'cypress')
const env = { ...process.env }

// Some shells/IDEs export this globally, which makes Electron start in
// "run as node" mode and causes Cypress to exit immediately.
delete env.ELECTRON_RUN_AS_NODE

/** Run Cypress once with these arguments; resolves with its exit code. */
function runCypress(cypressArgs) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [cypressBin, ...cypressArgs], {
      cwd: process.cwd(),
      env,
      stdio: 'inherit',
      windowsHide: false,
    })
    child.on('exit', (code, signal) => {
      if (signal) {
        process.kill(process.pid, signal)
        return
      }
      resolve(code ?? 1)
    })
    child.on('error', (error) => {
      const relBin = path.relative(process.cwd(), cypressBin)
      console.error(`Failed to launch Cypress via ${relBin}:`, error)
      resolve(1)
    })
  })
}

/** Where `--spec` is among the arguments, and the specs it lists. */
function specList() {
  for (let index = 0; index < args.length; index += 1) {
    if (args[index] === '--spec' && index + 1 < args.length) {
      return { at: index, inline: false, specs: args[index + 1].split(',').map(spec => spec.trim()).filter(Boolean) }
    }
    if (args[index].startsWith('--spec=')) {
      return { at: index, inline: true, specs: args[index].slice('--spec='.length).split(',').map(spec => spec.trim()).filter(Boolean) }
    }
  }
  return null
}

async function main() {
  const listed = args[0] === 'run' ? specList() : null
  if (!listed || listed.specs.length < 2) {
    process.exit(await runCypress(args))
  }
  // Several specs: one Cypress run for each. Between two specs of one run Cypress
  // clears the browser's storage for the origin `*`, which Chrome 158 refuses
  // ("* is not a valid URL"), and the run dies there with the first spec's result
  // only. Every spec passes in a run of its own.
  let failures = 0
  const outcomes = []
  for (const spec of listed.specs) {
    const specArgs = [...args]
    if (listed.inline) specArgs[listed.at] = `--spec=${spec}`
    else specArgs[listed.at + 1] = spec
    const code = await runCypress(specArgs)
    outcomes.push({ spec, code })
    failures += code
  }
  console.log('\n  Specs, one run each:')
  for (const { spec, code } of outcomes) {
    console.log(`    ${code === 0 ? 'passed' : `FAILED (exit ${code})`}  ${spec}`)
  }
  // Cypress exits with the number of failed tests; so does this, within a byte.
  process.exit(Math.min(failures, 254))
}

void main()
