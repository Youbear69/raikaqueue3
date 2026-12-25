export interface SandboxCommand {
  command: string
  hint: string
}

export interface SandboxGroup {
  id: string
  title: string
  commands: SandboxCommand[]
}

export const sandboxGroups: SandboxGroup[] = [
  {
    id: 'setup',
    title: 'เปิด/ตั้งค่าโหมดทดสอบ',
    commands: [
      { command: 'sv_cheats true', hint: 'เปิดใช้คำสั่งทดสอบในคอนโซล' },
      {
        command: 'citadel_hero_testing_enabled true',
        hint: 'เปิดโหมดทดสอบฮีโร่',
      },
      {
        command: 'citadel_hero_testing_infinite_money true',
        hint: 'เงินไม่จำกัดระหว่างทดสอบ',
      },
      {
        command: 'citadel_hero_testing_legendary_items true',
        hint: 'อนุญาตให้เสกไอเทม Legendary / Street Brawl',
      },
      {
        command: 'citadel_item_purchases_force_enhanced true',
        hint: 'บังคับให้ไอเทมที่ซื้อเป็น Enhanced',
      },
      {
        command: 'citadel_item_purchases_force_corrupted true',
        hint: 'บังคับให้ไอเทมที่ซื้อเป็น Corrupted',
      },
    ],
  },
  {
    id: 'economy',
    title: 'เงินและเลเวล',
    commands: [
      { command: 'kingme', hint: 'ให้เงินและเลเวลแบบเต็มชุดสำหรับทดสอบ' },
      { command: 'citadel_give_gold 9999', hint: 'เพิ่มเงิน 9999' },
      { command: 'givelevelupgold 1', hint: 'ให้โบนัสเลเวลอัพ 1 ครั้ง' },
      { command: 'givelevelupgold 35', hint: 'ให้โบนัสเลเวลอัพ 35 ครั้ง' },
      { command: 'giveallupgrades', hint: 'รับอัปเกรดทั้งหมด' },
      { command: 'resetme', hint: 'รีเซ็ตฮีโร่กลับค่าเริ่มต้น' },
    ],
  },
  {
    id: 'practice',
    title: 'ฝึกซ้อมและดีบัก',
    commands: [
      {
        command: 'citadel_enable_fast_cooldowns',
        hint: 'ลดคูลดาวน์ให้สั้นลงมาก',
      },
      {
        command: 'citadel_disable_fast_cooldowns',
        hint: 'ปิดโหมดคูลดาวน์เร็ว',
      },
      {
        command: 'citadel_enable_fast_stamina',
        hint: 'ฟื้นสตามินาเร็วขึ้น',
      },
      {
        command: 'citadel_enable_no_hero_death',
        hint: 'ฮีโร่ไม่ตายระหว่างทดสอบ',
      },
      { command: 'noclip', hint: 'บินทะลุฉากได้' },
      { command: 'god', hint: 'อมตะ' },
      { command: 'healthpct 100', hint: 'ตั้งพลังชีวิตเป็น 100%' },
      { command: 'healthpct 50', hint: 'ตั้งพลังชีวิตเป็น 50%' },
      { command: 'lethaldamageme', hint: 'สร้างความเสียหายถึงตายให้ตัวเอง' },
      { command: 'hud_damagemeter true', hint: 'แสดงมิเตอร์ความเสียหาย' },
      { command: 'cl_showpos 1', hint: 'แสดงพิกัดตำแหน่งบนหน้าจอ' },
    ],
  },
  {
    id: 'spawn',
    title: 'เสกมอน/บอท/Urn',
    commands: [
      { command: 'citadel_spawn_urn', hint: 'เสก Urn' },
      {
        command: 'citadel_spawn_nearby_neutrals',
        hint: 'เสกมอนกลางใกล้ตัว',
      },
      { command: 'citadel_create_unit my_hero', hint: 'สร้างยูนิตฮีโร่ของตัวเอง' },
      { command: 'trooper_kill_all', hint: 'กำจัด Trooper ทั้งหมด' },
      { command: 'bot_kick_all', hint: 'เตะบอททั้งหมดออก' },
    ],
  },
  {
    id: 'cosmetic',
    title: 'ของอีเวนต์/Cosmetic',
    commands: [
      {
        command: 'giveitem cosmetic_item_snowball',
        hint: 'เสก Snowball แบบไอเทม Cosmetic รหัส cosmetic_item_snowball',
      },
      {
        command: 'giveitem cosmetic_item_voting_poster',
        hint: 'เสก Voting Poster',
      },
      {
        command: 'giveitem seasonal_ability_eat_halloween_candy',
        hint: 'เสกความสามารถกินลูกกวาดฮาโลวีน',
      },
    ],
  },
]
