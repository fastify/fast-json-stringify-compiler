'use strict'

const { test } = require('node:test')
const fastify = require('fastify')
const FjsCompiler = require('../index')

const userSchema = Object.freeze({
  type: 'object',
  properties: {
    id: { type: 'integer' },
    name: { type: 'string' },
    createdAt: { type: 'string', format: 'date-time' }
  },
  required: ['id', 'name']
})

test('objectMechanism is forwarded to fast-json-stringify', t => {
  t.plan(1)
  const factory = FjsCompiler()
  t.assert.throws(() => {
    factory({}, { objectMechanism: 'not-a-mechanism' })({ schema: userSchema })
  }, /Unsupported object mechanism not-a-mechanism/)
})

test('objectMechanism: native, the default, produces the same output as objectMechanism: default', t => {
  t.plan(2)
  const factory = FjsCompiler()
  const serializeUnset = factory({}, {})({ schema: userSchema })
  const serializeNative = factory({}, { objectMechanism: 'native' })({ schema: userSchema })
  const serializeDefault = factory({}, { objectMechanism: 'default' })({ schema: userSchema })

  const input = { id: 1, name: 'alice', passwordHash: 'secret', createdAt: new Date(0) }
  t.assert.equal(serializeNative(input), serializeDefault(input))
  t.assert.equal(serializeUnset(input), serializeDefault(input))
})

for (const objectMechanism of ['native', 'default']) {
  test(`fastify integration with objectMechanism: ${objectMechanism}`, async t => {
    const factory = FjsCompiler()

    const app = fastify({
      schemaController: {
        serializerOptions: {
          objectMechanism
        },
        compilersFactory: {
          buildSerializer: factory
        }
      }
    })

    app.get('/', {
      handler: async () => ({ id: 1, name: 'alice', passwordHash: 'secret', createdAt: new Date(0) }),
      schema: {
        response: {
          200: userSchema
        }
      }
    })

    const res = await app.inject({ url: '/', method: 'GET' })

    t.assert.equal(res.statusCode, 200)
    t.assert.equal(res.body, '{"id":1,"name":"alice","createdAt":"1970-01-01T00:00:00.000Z"}')
  })
}
