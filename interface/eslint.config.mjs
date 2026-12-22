import next from 'eslint-config-next/core-web-vitals'
import nextTypescript from 'eslint-config-next/typescript'

const eslintConfig = [
  ...next,
  ...nextTypescript,
  { ignores: ['.next/', 'src/payload-types.ts', 'src/migrations/', 'src/app/(payload)/'] },
]

export default eslintConfig
