/** Custom emoji IDs for the TempVoice interface panel */
export const tvIcons = {
  name: { id: '1522118902862053537', name: 'tv_name' },
  limit: { id: '1522118900651790376', name: 'tv_limit' },
  privacy: { id: '1522118898479272047', name: 'tv_privacy' },
  waiting: { id: '1522118896264548352', name: 'tv_waiting' },
  chat: { id: '1522118893475336192', name: 'tv_chat' },
  trust: { id: '1522118890522411050', name: 'tv_trust' },
  untrust: { id: '1522118888240709652', name: 'tv_untrust' },
  invite: { id: '1522118885485318174', name: 'tv_invite' },
  kick: { id: '1522118882142457896', name: 'tv_kick' },
  region: { id: '1522118879743180901', name: 'tv_region' },
  block: { id: '1522118877155164251', name: 'tv_block' },
  unblock: { id: '1522118874940702760', name: 'tv_unblock' },
  claim: { id: '1522118872512204970', name: 'tv_claim' },
  transfer: { id: '1522118870247145543', name: 'tv_transfer' },
  delete: { id: '1522118867420315798', name: 'tv_delete' },
} as const;

export type TvButtonKey = keyof typeof tvIcons;
