/**
 * 공유: 토스 공유 링크 + 메시지 + 카드 이미지
 * - 링크는 앱 안에서 Share.createLink로 만들어요 (intoss://앱이름/경로).
 * - 카톡 미리보기 이미지는 공개 주소(https)여야 해서, VITE_OG_BASE에 올려 둔 이미지 주소를 써요. 없으면 토스 기본 미리보기가 나가요.
 * - 받는 사람을 속이는 문구(가짜 마감, 거짓 약속)나 공유 보상은 쓰지 않아요.
 */
import { Share, saveBase64Data } from '@apps-in-toss/web-framework';
import { NAKSHATRA } from '../vedic/texts';

export const APP_SCHEME = 'intoss://moon-star';
const OG_BASE = (import.meta.env.VITE_OG_BASE as string | undefined)?.replace(/\/$/, '') || '';

export interface Invite {
  nak: number;
  rashi: number;
  name: string;
}

/** 링크에 들어 있는 궁합 초대를 읽어요 */
export function readInvite(): Invite | null {
  try {
    const q = new URLSearchParams(window.location.search);
    if (q.get('invite') !== '1') return null;
    const nak = Number(q.get('n'));
    const rashi = Number(q.get('r'));
    if (!(nak >= 0 && nak < 27 && rashi >= 0 && rashi < 12)) return null;
    return { nak, rashi, name: (q.get('nm') || '').slice(0, 10) };
  } catch {
    return null;
  }
}

async function makeLink(path: string, og?: string): Promise<string | null> {
  try {
    return await Share.createLink({ path: `${APP_SCHEME}${path}`, ogImageUrl: og && OG_BASE ? `${OG_BASE}/${og}` : undefined });
  } catch {
    return null;
  }
}

export interface ShareDraft {
  message: string;
  link: string | null;
}

/** 내 탄생 별 공유: 자기 정체성 + 호기심 간극(너는?) + 쉬운 행동(생일만) */
export async function draftStarShare(nak: number): Promise<ShareDraft> {
  const n = NAKSHATRA[nak];
  const link = await makeLink('/', `nak-${String(nak + 1).padStart(2, '0')}.png`);
  const message = [
    `나는 태어날 때 달이 '${n.name}' 별에 있었대.`,
    `별명은 「${n.nick}」, 키워드는 '${n.key}'. 좀 맞는 것 같아.`,
    `너는 27개 탄생 별 중에 어디서 태어났어? 생일만 넣으면 바로 나와 ☾`,
  ].join('\n');
  return { message, link };
}

/** 궁합 초대: 내 쪽은 이미 했다는 약속 + 상대를 부르는 말 + 점수 비교 */
export async function draftCompatInvite(me: Invite): Promise<ShareDraft> {
  const q = new URLSearchParams({ invite: '1', n: String(me.nak), r: String(me.rashi), nm: me.name });
  const link = await makeLink(`/?${q.toString()}`, 'compat.png');
  const message = [
    `우리 별 궁합 보려고 내 별은 먼저 넣어 놨어.`,
    `인도 점성학으로 보는 36점 만점 궁합이래. 네 생일만 넣으면 우리 점수가 바로 나와 ☾`,
  ].join('\n');
  return { message, link };
}

/** 궁합 결과 공유: 결과 자랑 + 다음 사람을 부르는 질문 */
export async function draftCompatResult(score: number, title: string, best: string, me: Invite): Promise<ShareDraft> {
  const q = new URLSearchParams({ invite: '1', n: String(me.nak), r: String(me.rashi), nm: me.name });
  const link = await makeLink(`/?${q.toString()}`, 'compat.png');
  const message = [
    `우리 별 궁합 ${score}점(36점 만점), 「${title}」 나왔어.`,
    `특히 '${best}' 항목이 제일 잘 맞는대.`,
    `너랑 나는 몇 점일까? 생일만 넣으면 나와 ☾`,
  ].join('\n');
  return { message, link };
}

export async function sendMessage(d: ShareDraft): Promise<'sent' | 'copied' | 'failed'> {
  const text = d.link ? `${d.message}\n${d.link}` : d.message;
  try {
    await Share.sendMessage({ message: text });
    return 'sent';
  } catch {
    try {
      if (navigator.share) {
        await navigator.share({ text });
        return 'sent';
      }
    } catch {
      /* 사용자가 닫음 */
    }
    try {
      await navigator.clipboard.writeText(text);
      return 'copied';
    } catch {
      return 'failed';
    }
  }
}

/** 카드 이미지를 사진첩에 저장하거나, 안 되면 공유 시트로 보내요 */
export async function saveImage(dataUrl: string, fileName: string): Promise<'saved' | 'shared' | 'failed'> {
  const base64 = dataUrl.split(',')[1];
  try {
    if (saveBase64Data.isSupported()) {
      await saveBase64Data({ data: base64, fileName, mimeType: 'image/png' });
      return 'saved';
    }
  } catch {
    /* 아래로 */
  }
  try {
    const blob = await (await fetch(dataUrl)).blob();
    const file = new File([blob], fileName, { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file] });
      return 'shared';
    }
  } catch {
    /* 아래로 */
  }
  return 'failed';
}
