import test from 'node:test'
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { ambienteDaSuite } from '../tools/ambiente-testes.mjs'

test('E-206: suíte descarta estado, opções e credenciais herdadas', () => {
  const env = ambienteDaSuite('/tmp/suite', { PATH: '/bin', HOME: '/real', MOTOR_HOME: '/real/motor', MOTOR_SEM_VERMELHO: '1', CODEX_HOME: '/real/codex', HII_CODEX_BIN: '/real/codex', GIT_DIR: '/real/repo', OPENAI_API_KEY: 'sensivel', GH_TOKEN: 'sensivel', NODE_OPTIONS: '--require arquivo', AWS_ACCESS_KEY_ID:'chave', SSH_AUTH_SOCK:'/real/ssh', LD_PRELOAD:'/real/lib', PYTHONPATH:'/real/python', BASH_ENV:'/real/env' }, 'linux')
  assert.equal(env.PATH, '/bin')
  assert.equal(env.MOTOR_HOME, join('/tmp/suite', 'motor'))
  assert.equal(env.CODEX_HOME, join('/tmp/suite', 'codex'))
  assert.equal(env.HOME, join('/tmp/suite', 'home'))
  for (const k of ['MOTOR_SEM_VERMELHO', 'HII_CODEX_BIN', 'GIT_DIR', 'OPENAI_API_KEY', 'GH_TOKEN', 'NODE_OPTIONS', 'AWS_ACCESS_KEY_ID', 'SSH_AUTH_SOCK', 'LD_PRELOAD', 'PYTHONPATH', 'BASH_ENV']) assert.equal(env[k], undefined)
  assert.equal(env.GIT_CONFIG_GLOBAL, '/dev/null')
})
