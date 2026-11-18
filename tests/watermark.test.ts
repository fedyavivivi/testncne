import { describe, it, expect } from 'vitest';
import { watermarkText } from '../src/components/layout/watermark';

describe('водяной знак', () => {
  it('начинается с адреса сайта, затем ID пользователя', () => {
    expect(watermarkText('testncne.surge.sh', 'AbC123uid')).toBe('testncne.surge.sh · ID AbC123uid');
  });

  it('для гостя вместо ID — «гость»', () => {
    expect(watermarkText('testncne.surge.sh', null)).toBe('testncne.surge.sh · ID гость');
  });
});
