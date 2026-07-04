import { getOpenCodeModels } from '../../utils/loadtest'

export default defineEventHandler(async () => {
  const models = await getOpenCodeModels()
  return { models }
})
