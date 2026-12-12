import assert from 'node:assert/strict'
import test from 'node:test'
import { canAccessRole, getDashboardPath } from './authNavigation.js'

test('authenticated roles open the matching dashboard', () => {
  assert.equal(getDashboardPath({ role: 'admin' }), '/admin/dashboard')
  assert.equal(getDashboardPath({ role: 'student' }), '/app/dashboard')
  assert.equal(getDashboardPath({ role: 'faculty' }), '/app/dashboard')
})

test('protected routes permit only their declared roles', () => {
  assert.equal(canAccessRole({ role: 'faculty' }, ['student', 'faculty']), true)
  assert.equal(canAccessRole({ role: 'admin' }, ['student', 'faculty']), false)
  assert.equal(canAccessRole({ role: 'admin' }, ['admin']), true)
  assert.equal(canAccessRole({ role: 'student' }), true)
  assert.equal(canAccessRole(null, ['student']), false)
})
