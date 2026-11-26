export { createHttp, USER_AGENT, type Http } from './http'
export { htmlToText, decodeEntities } from './html'
export type { JobSource, SearchQuery, SourceContext } from './types'
export { getonbrd } from './getonbrd'
export { remoteok } from './remoteok'
export { weworkremotely } from './weworkremotely'
export { matchesKeywords } from './keywords'
export { greenhouse } from './greenhouse'
export { lever } from './lever'
export { ashby } from './ashby'
export { DEFAULT_BOARDS } from './boards'

import { ashby } from './ashby'
import { getonbrd } from './getonbrd'
import { greenhouse } from './greenhouse'
import { lever } from './lever'
import { remoteok } from './remoteok'
import type { JobSource } from './types'
import { weworkremotely } from './weworkremotely'

export const ALL_SOURCES: JobSource[] = [getonbrd, remoteok, weworkremotely, greenhouse, lever, ashby]
export const getSource = (id: string): JobSource | undefined => ALL_SOURCES.find((s) => s.id === id)
