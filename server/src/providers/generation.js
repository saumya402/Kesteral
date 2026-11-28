import {config} from '../config.js';
import {createAIRouterProvider,GenerationProviderError} from './airouter.js';

export function getGenerationProvider(options={}){
  if(config.provider==='airouter')return createAIRouterProvider(options);
  throw new GenerationProviderError(`Text-generation provider "${config.provider}" is disabled. Set AI_PROVIDER=airouter.`,'UNSUPPORTED_PROVIDER');
}
