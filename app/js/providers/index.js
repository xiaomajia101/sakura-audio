/**
 * Provider 统一出口
 * ============================
 * UI / pipeline 只从这里拿 provider，不直接 import 具体实现。
 */

import './mock.js';
import './stubs.js';
import { getProvider, listProviders } from './base.js';
import { ACTIVE_PROVIDERS } from './config.js';

export { listProviders };
export { STYLE_DEFS, DURATION_PLANS, LANGUAGES, mockImageDataUrl } from './mock.js';

/** 取当前生效的某能力 provider */
export function activeProvider(kind) {
  return getProvider(ACTIVE_PROVIDERS[kind] || 'mock');
}
