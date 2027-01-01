/**
 * 27개 낙샤트라 상세 풀이 (오락용)
 * deity·symbol·gana·nature는 전통 분류를 따르고, 문장은 한국 사용자에게 맞게 새로 썼어요.
 */

export type Nature = 'dhruva' | 'chara' | 'ugra' | 'mishra' | 'laghu' | 'mridu' | 'tikshna';
export type Gana = 'deva' | 'manushya' | 'rakshasa';

export interface NakshatraDetail {
  roman: string;
  deity: string;
  symbol: string;
  gana: Gana;
  nature: Nature;
  strengths: [string, string];
  caution: string;
  love: string;
  work: string;
}

export const NAKSHATRA_DETAIL: NakshatraDetail[] = [
  { roman: 'Aśvinī', deity: '치유의 쌍둥이 신 아슈윈', symbol: '말의 머리', gana: 'deva', nature: 'laghu',
    strengths: ['판단이 빠르고 첫 발을 망설이지 않아요', '아픈 사람, 지친 사람을 일으켜 세우는 힘이 있어요'],
    caution: '시작은 빠른데 마무리가 흐려질 때가 있어요. 끝맺는 사람을 곁에 두면 좋아요.',
    love: '마음이 생기면 숨기지 못하고 먼저 다가가요. 설렘이 오래가도록 새로운 경험을 같이 쌓는 게 좋아요.',
    work: '속도가 중요한 일, 처음 길을 내는 일, 사람을 돕는 일에서 실력이 드러나요.' },
  { roman: 'Bharaṇī', deity: '정의의 신 야마', symbol: '생명을 품은 그릇', gana: 'manushya', nature: 'ugra',
    strengths: ['남들이 피하는 결정을 대신 내려 줄 수 있어요', '맡은 일을 끝까지 품고 키워 내는 끈기가 있어요'],
    caution: '혼자 너무 많은 무게를 지려 해요. 힘들 땐 힘들다고 말해도 괜찮아요.',
    love: '사랑에 진심이고 깊게 빠져요. 서로의 선을 존중할 때 관계가 더 편안해져요.',
    work: '책임이 큰 자리, 위기를 정리하는 일, 사람과 자원을 관리하는 일에 강해요.' },
  { roman: 'Kṛttikā', deity: '불의 신 아그니', symbol: '날카로운 칼날', gana: 'rakshasa', nature: 'mishra',
    strengths: ['문제의 핵심을 한 번에 짚어 내요', '옳다고 믿는 것을 끝까지 지켜요'],
    caution: '말이 칼처럼 날카롭게 들릴 수 있어요. 결론 앞에 한마디 온기를 붙여 보세요.',
    love: '겉은 단단해도 속은 보호해 주고 싶은 마음이 커요. 솔직함을 이해해 주는 사람과 잘 맞아요.',
    work: '품질을 따지는 일, 비평과 검수, 리더 역할에서 빛나요.' },
  { roman: 'Rohiṇī', deity: '창조의 신 브라흐마', symbol: '소가 끄는 수레', gana: 'manushya', nature: 'dhruva',
    strengths: ['사람을 편하게 끄는 따뜻한 매력이 있어요', '아름답게 가꾸고 풍성하게 키우는 감각이 있어요'],
    caution: '좋아하는 것에 대한 소유욕이 커질 수 있어요. 가끔은 놓아 주는 연습도 필요해요.',
    love: '다정하고 로맨틱해요. 안정감 있는 관계 안에서 가장 크게 피어나요.',
    work: '디자인, 음식, 뷰티, 브랜드처럼 감각과 풍요를 다루는 일에 잘 맞아요.' },
  { roman: 'Mṛgaśirā', deity: '달의 신 소마', symbol: '사슴의 머리', gana: 'deva', nature: 'mridu',
    strengths: ['호기심이 많아 무엇이든 빨리 배워요', '부드러운 말솜씨로 사람 사이를 이어요'],
    caution: '더 좋은 것을 찾느라 한곳에 머물기 어려울 수 있어요. 고른 것을 믿어 보세요.',
    love: '대화가 잘 통하는 사람에게 끌려요. 함께 새로운 곳을 탐험하는 연애가 잘 맞아요.',
    work: '조사, 기획, 글쓰기, 여행·탐색과 관련된 일에서 재능이 보여요.' },
  { roman: 'Ārdrā', deity: '폭풍의 신 루드라', symbol: '한 방울의 눈물', gana: 'manushya', nature: 'tikshna',
    strengths: ['흔들린 뒤 더 단단해지는 회복력이 있어요', '낡은 것을 바꿔야 할 때를 정확히 알아요'],
    caution: '감정이 폭풍처럼 몰려올 때가 있어요. 큰 결정은 마음이 가라앉은 뒤에 해요.',
    love: '깊이 공감하고 진하게 사랑해요. 감정을 솔직하게 나눌 수 있는 관계가 필요해요.',
    work: '기술, 분석, 위기 대응처럼 복잡한 문제를 푸는 일에 강해요.' },
  { roman: 'Punarvasu', deity: '무한의 어머니 아디티', symbol: '화살을 담는 통', gana: 'deva', nature: 'chara',
    strengths: ['넘어져도 다시 시작하는 낙천성이 있어요', '주변을 편안하게 만드는 너그러움이 있어요'],
    caution: '좋게 넘기려다 꼭 할 말을 놓칠 때가 있어요. 필요한 말은 부드럽게라도 해요.',
    love: '친구 같은 편안한 사랑을 좋아해요. 함께 웃는 시간이 관계를 지켜 줘요.',
    work: '가르치는 일, 상담, 여행·이동이 많은 일에서 힘이 나요.' },
  { roman: 'Puṣya', deity: '신들의 스승 브리하스파티', symbol: '꽃과 젖을 주는 젖소', gana: 'deva', nature: 'laghu',
    strengths: ['사람을 돌보고 키우는 마음이 커요', '믿음직하다는 말을 자주 들어요'],
    caution: '남을 챙기느라 내 몫을 놓칠 수 있어요. 나를 돌보는 것도 할 일 목록에 넣어요.',
    love: '헌신적이고 가정적이에요. 서로 보살펴 주는 관계에서 가장 행복해요.',
    work: '교육, 돌봄, 운영, 공공 서비스처럼 사람을 지키는 일에 잘 맞아요.' },
  { roman: 'Āśleṣā', deity: '뱀의 신 나가', symbol: '똬리를 튼 뱀', gana: 'rakshasa', nature: 'tikshna',
    strengths: ['사람의 속마음을 꿰뚫어 봐요', '말 한마디로 분위기를 바꾸는 설득력이 있어요'],
    caution: '경계심이 커서 마음을 여는 데 시간이 걸려요. 믿을 만한 사람에겐 조금 더 기대 보세요.',
    love: '한번 마음을 주면 깊고 진해요. 신뢰가 쌓이면 누구보다 든든한 짝이 돼요.',
    work: '심리, 전략, 협상, 연구처럼 보이지 않는 것을 읽는 일에서 실력이 나와요.' },
  { roman: 'Maghā', deity: '조상의 혼 피트리', symbol: '왕좌', gana: 'rakshasa', nature: 'ugra',
    strengths: ['자연스럽게 앞자리에 서는 품격이 있어요', '뿌리와 전통을 소중히 지켜요'],
    caution: '자존심이 상처받으면 오래 기억해요. 인정받고 싶은 마음을 솔직하게 말해도 괜찮아요.',
    love: '존중받는 관계를 원해요. 서로를 자랑스러워하는 사이일 때 가장 빛나요.',
    work: '리더십, 가업, 역사·전통과 이어진 일, 대표 역할에 잘 맞아요.' },
  { roman: 'Pūrva Phalgunī', deity: '복의 신 바가', symbol: '침대의 앞다리', gana: 'manushya', nature: 'ugra',
    strengths: ['삶을 즐길 줄 알고 사람들을 웃게 해요', '창작과 표현에 재능이 있어요'],
    caution: '즐거움을 미루기 어려워 할 일이 밀릴 수 있어요. 일과 쉼의 순서를 정해 두세요.',
    love: '낭만적이고 표현이 풍부해요. 데이트와 이벤트로 사랑을 확인하는 걸 좋아해요.',
    work: '엔터테인먼트, 예술, 이벤트, 사람을 모으는 일에서 빛나요.' },
  { roman: 'Uttara Phalgunī', deity: '약속의 신 아랴만', symbol: '침대의 뒷다리', gana: 'manushya', nature: 'dhruva',
    strengths: ['한번 한 약속은 반드시 지켜요', '오래가는 관계와 팀을 만들어요'],
    caution: '책임감 때문에 거절을 잘 못 해요. 내 시간을 지키는 거절도 필요해요.',
    love: '진지하고 안정적인 관계를 원해요. 결혼과 동반자 관계에 운이 따르는 별이에요.',
    work: '계약, 인사, 파트너십, 조직을 꾸리는 일에 강해요.' },
  { roman: 'Hasta', deity: '태양신 사비트리', symbol: '펼친 손', gana: 'deva', nature: 'laghu',
    strengths: ['손으로 만들고 고치는 재주가 있어요', '계획을 실제로 옮기는 실행력이 있어요'],
    caution: '잘하려는 마음에 걱정이 앞설 수 있어요. 완벽보다 완료를 목표로 해요.',
    love: '말보다 행동으로 사랑을 보여 줘요. 작은 챙김을 알아봐 주는 사람과 잘 맞아요.',
    work: '공예, 요리, 개발, 손재주와 꼼꼼함이 필요한 일에 잘 맞아요.' },
  { roman: 'Citrā', deity: '하늘의 건축가 비슈바카르마', symbol: '빛나는 보석', gana: 'rakshasa', nature: 'mridu',
    strengths: ['보기 좋고 잘 짜인 것을 만드는 감각이 있어요', '자기만의 스타일이 분명해요'],
    caution: '겉모습에 신경 쓰다 지칠 수 있어요. 나만 아는 쉼표도 챙겨요.',
    love: '매력적이고 존재감이 있어요. 서로의 개성을 아껴 주는 관계가 오래가요.',
    work: '디자인, 건축, 패션, 브랜딩처럼 아름다움을 설계하는 일에서 빛나요.' },
  { roman: 'Svātī', deity: '바람의 신 바유', symbol: '바람에 흔들리는 새싹', gana: 'deva', nature: 'chara',
    strengths: ['자기 속도로 꾸준히 자라는 독립심이 있어요', '협상과 균형 잡기에 능해요'],
    caution: '이리저리 흔들리는 마음에 결정이 늦어질 수 있어요. 기한을 정해 두면 좋아요.',
    love: '자유를 존중해 주는 사람에게 마음을 열어요. 숨 쉴 틈이 있는 관계가 잘 맞아요.',
    work: '무역, 영업, 프리랜서, 여러 곳을 오가는 일에서 힘을 내요.' },
  { roman: 'Viśākhā', deity: '인드라와 아그니', symbol: '꽃으로 꾸민 문', gana: 'rakshasa', nature: 'mishra',
    strengths: ['정한 목표를 향해 끈질기게 가요', '갈림길에서 결단하는 힘이 있어요'],
    caution: '목표에 몰두하다 주변을 못 볼 때가 있어요. 함께 가는 사람의 속도도 살펴요.',
    love: '열정적으로 사랑하고 함께 성장하길 원해요. 같은 꿈을 꾸는 사람과 잘 맞아요.',
    work: '목표가 분명한 일, 경쟁이 있는 분야, 성과로 말하는 자리에 강해요.' },
  { roman: 'Anurādhā', deity: '우정의 신 미트라', symbol: '피어난 연꽃', gana: 'deva', nature: 'mridu',
    strengths: ['낯선 곳에서도 금방 친구를 만들어요', '함께하는 사람에게 깊이 헌신해요'],
    caution: '관계가 틀어지면 크게 흔들려요. 나만의 중심을 따로 잡아 두면 좋아요.',
    love: '의리 있고 다정해요. 오래된 친구 같은 연인이 가장 잘 맞아요.',
    work: '팀 운영, 커뮤니티, 해외 협력, 사람을 잇는 일에서 빛나요.' },
  { roman: 'Jyeṣṭhā', deity: '신들의 왕 인드라', symbol: '둥근 귀걸이', gana: 'rakshasa', nature: 'tikshna',
    strengths: ['위기에서 앞장서는 책임감이 있어요', '사람들을 지키는 보호 본능이 강해요'],
    caution: '모든 걸 통제하고 싶어질 때가 있어요. 맡기고 기다리는 것도 리더십이에요.',
    love: '내 사람을 지키는 사랑을 해요. 서로 기댈 수 있는 관계일 때 마음이 놓여요.',
    work: '관리자, 보안, 위기관리처럼 책임과 권한이 큰 일에 잘 맞아요.' },
  { roman: 'Mūla', deity: '해체의 여신 니르리티', symbol: '묶인 뿌리', gana: 'rakshasa', nature: 'tikshna',
    strengths: ['겉을 걷어 내고 본질을 찾아요', '처음부터 다시 세우는 용기가 있어요'],
    caution: '다 무너뜨리고 다시 하고 싶어질 때가 있어요. 지킬 것을 먼저 정해 두세요.',
    love: '진짜 마음을 확인하고 싶어 해요. 깊은 대화가 되는 관계가 오래가요.',
    work: '연구, 탐사, 구조조정, 근본 원인을 찾는 일에서 실력이 나와요.' },
  { roman: 'Pūrva Āṣāḍhā', deity: '물의 여신 아파스', symbol: '키질하는 부채', gana: 'manushya', nature: 'ugra',
    strengths: ['쉽게 꺾이지 않는 자신감이 있어요', '자기 생각으로 사람들을 움직여요'],
    caution: '내가 옳다는 확신이 고집이 될 수 있어요. 반대 의견에서 힌트를 찾아보세요.',
    love: '사랑에 솔직하고 적극적이에요. 서로를 응원해 주는 관계에서 힘을 얻어요.',
    work: '설득, 홍보, 강연, 새 아이디어를 퍼뜨리는 일에 강해요.' },
  { roman: 'Uttara Āṣāḍhā', deity: '모든 신들 비슈바데바', symbol: '코끼리의 엄니', gana: 'manushya', nature: 'dhruva',
    strengths: ['늦게라도 반드시 해내는 끈기가 있어요', '원칙을 지켜서 신뢰를 얻어요'],
    caution: '스스로에게 너무 엄격할 수 있어요. 해낸 것을 칭찬하는 시간도 가져요.',
    love: '한결같고 믿음직한 사랑을 해요. 시간이 갈수록 더 단단해지는 관계예요.',
    work: '공공, 법, 경영처럼 오래 쌓아 올리는 일에서 큰 결과를 내요.' },
  { roman: 'Śravaṇa', deity: '보존의 신 비슈누', symbol: '세 개의 발자국과 귀', gana: 'deva', nature: 'chara',
    strengths: ['잘 듣고 잘 배워요', '들은 것을 엮어 길을 만드는 지혜가 있어요'],
    caution: '남의 말에 마음이 쉽게 흔들릴 수 있어요. 내 판단도 믿어 주세요.',
    love: '상대의 이야기를 끝까지 들어 줘요. 대화가 쌓이는 관계에서 행복해요.',
    work: '교육, 미디어, 상담, 정보를 다루는 일에 잘 맞아요.' },
  { roman: 'Dhaniṣṭhā', deity: '여덟 풍요의 신 바수', symbol: '작은 북', gana: 'rakshasa', nature: 'chara',
    strengths: ['리듬감과 흥으로 자리를 살려요', '여럿이 함께하는 일에서 운이 따라요'],
    caution: '바쁘게 움직이다 내 마음을 돌볼 시간을 놓쳐요. 혼자 쉬는 날을 만들어요.',
    love: '함께 놀고 웃는 관계를 좋아해요. 취미를 공유하는 연인과 잘 맞아요.',
    work: '음악, 스포츠, 팀 프로젝트, 자원을 모으는 일에서 빛나요.' },
  { roman: 'Śatabhiṣā', deity: '바다의 신 바루나', symbol: '빈 원', gana: 'rakshasa', nature: 'chara',
    strengths: ['혼자 깊이 파고들어 남들이 못 푼 문제를 풀어요', '독립적이고 생각이 자유로워요'],
    caution: '혼자 있는 시간이 길어지면 외로움이 쌓여요. 가끔은 먼저 연락해 보세요.',
    love: '서두르지 않고 천천히 마음을 열어요. 각자의 공간을 존중하는 관계가 잘 맞아요.',
    work: '과학, 의료, IT, 데이터처럼 전문성이 필요한 일에 강해요.' },
  { roman: 'Pūrva Bhādrapadā', deity: '외발의 신 아자 에카파다', symbol: '두 얼굴의 사람', gana: 'manushya', nature: 'ugra',
    strengths: ['조용해 보여도 안에 큰 열정이 있어요', '이상을 위해 크게 움직이는 힘이 있어요'],
    caution: '극과 극을 오갈 수 있어요. 하루의 루틴이 마음을 안정시켜 줘요.',
    love: '깊고 진지한 사랑을 해요. 가치관이 맞는 사람과 오래가요.',
    work: '사회적 가치가 있는 일, 철학·종교·연구, 변화를 이끄는 일에 맞아요.' },
  { roman: 'Uttara Bhādrapadā', deity: '심해의 뱀 아히르 부드냐', symbol: '침대의 뒷다리', gana: 'manushya', nature: 'dhruva',
    strengths: ['깊고 차분하게 중심을 잡아요', '흔들리는 사람들 곁을 지켜 줘요'],
    caution: '감정을 너무 안으로만 삭여요. 털어놓을 사람이 한 명은 있으면 좋아요.',
    love: '조용하지만 한결같은 사랑을 해요. 시간이 갈수록 깊어지는 관계예요.',
    work: '상담, 재무, 운영, 장기 계획이 필요한 일에서 믿음을 얻어요.' },
  { roman: 'Revatī', deity: '길잡이 신 푸샨', symbol: '헤엄치는 물고기', gana: 'deva', nature: 'mridu',
    strengths: ['다정하게 사람을 이끌어요', '끝맺음과 새 출발을 잘 도와요'],
    caution: '남의 아픔을 내 것처럼 느껴 지칠 수 있어요. 마음의 경계를 지켜요.',
    love: '배려 깊고 따뜻해요. 서로를 보살피는 동화 같은 관계를 꿈꿔요.',
    work: '예술, 여행, 돌봄, 사람을 안내하는 일에서 빛나요.' },
];

export const GANA_KO: Record<Gana, { name: string; line: string }> = {
  deva: { name: '순한 하늘형', line: '온화하고 너그러운 기질' },
  manushya: { name: '균형 잡힌 사람형', line: '현실적이고 균형 잡힌 기질' },
  rakshasa: { name: '강한 야생형', line: '강하고 독립적인 기질' },
};

/** 오늘 달이 지나는 낙샤트라의 성질 → 오늘 하기 좋은 일 */
export const NATURE_DAY: Record<Nature, { name: string; good: string }> = {
  dhruva: { name: '고정의 날', good: '오래 갈 일을 시작하거나 약속을 정하기 좋아요' },
  chara: { name: '움직임의 날', good: '이동, 외출, 새로운 시도에 잘 맞아요' },
  ugra: { name: '강한 날', good: '미뤄 둔 결단이나 경쟁하는 일에 힘이 실려요' },
  mishra: { name: '섞임의 날', good: '여러 사람과 하는 일상 업무가 잘 풀려요' },
  laghu: { name: '가벼운 날', good: '배우기, 쇼핑, 빨리 끝낼 일에 좋아요' },
  mridu: { name: '부드러운 날', good: '사랑, 취미, 아름다운 것을 가꾸기 좋아요' },
  tikshna: { name: '날카로운 날', good: '끊어 낼 것을 정리하고 한 가지에 집중하기 좋아요' },
};

/** 파다(1~4) → 나밤샤 별자리의 원소 */
export const PADA_ELEMENT = [
  { name: '불', line: '행동으로 먼저 보여 주는 결' },
  { name: '흙', line: '실속과 결과를 챙기는 결' },
  { name: '바람', line: '생각과 말로 길을 여는 결' },
  { name: '물', line: '감정과 직관으로 느끼는 결' },
];
export function padaElement(nakshatra: number, pada: number) {
  const navamsaSign = (nakshatra * 4 + (pada - 1)) % 12;
  return PADA_ELEMENT[navamsaSign % 4];
}
