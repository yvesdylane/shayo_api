import { clientNetwork } from './clientNetwork';

describe('clientNetwork', () => {
  it('keeps an IPv4 address, also when it is written as IPv6', () => {
    expect(clientNetwork('41.202.1.9')).toBe('41.202.1.9');
    expect(clientNetwork('::ffff:41.202.1.9')).toBe('41.202.1.9');
  });

  it.each([
    ['2001:db8:1:2::1', '2001:db8:1:2::/64'],
    ['2001:0db8:0001:0002:ffff:1:2:3', '2001:db8:1:2::/64'],
    ['2001:db8::9', '2001:db8:0:0::/64'],
    ['::1', '0:0:0:0::/64'],
    ['fe80::1%eth0', 'fe80:0:0:0::/64'],
  ])('counts %s as its network', (ip, network) => {
    expect(clientNetwork(ip)).toBe(network);
  });

  it('leaves anything else alone', () => {
    expect(clientNetwork('unknown')).toBe('unknown');
  });
});
