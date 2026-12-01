import type {Tool} from '@/lib/catalog';
import {comparableMonthlyPrice, formatUsd, getToolPricing} from '@/lib/tool-pricing';
import {ToolPriceSummary} from './ToolPricing';
import {ArrowUpRight, ChevronDown} from './Icons';
import {Fragment, type ReactNode} from 'react';

function PlanTerms({text}: {text: string}) {
  return <>{text.split('·').map((term, index) =>
    <Fragment key={index}>{index > 0 && <>·<wbr/></>}{term}</Fragment>
  )}</>;
}

function PriceEnding({children}: {children: ReactNode}) {
  return <span className="profile-price-ending">{children}<ChevronDown size={13} aria-hidden="true"/></span>;
}

export function ProfilePrice({tool}: {tool: Tool}) {
  const pricing = getToolPricing(tool.id);
  const monthly = comparableMonthlyPrice(pricing);
  const annual = comparableMonthlyPrice(pricing, 'annual');
  const amount = monthly ?? annual;
  if (!pricing || amount === null) {
    const terms = tool.pricing.trimEnd();
    const lastWord = terms.match(/[^\s·]+$/u)?.[0] ?? '';
    return <a className="profile-price" href="#pricing"><span>
      <PlanTerms text={terms.slice(0, terms.length - lastWord.length)}/><PriceEnding>{lastWord}</PriceEnding>
    </span></a>;
  }
  const rate = formatUsd(amount) + ' /인·월';
  return <a className="profile-price" href="#pricing">
    {pricing.freeTier === 'available' && <span>무료 플랜 있음</span>}
    {pricing.freeTier === 'trial' && <span>무료 체험</span>}
    <strong>{pricing.paid.plan} {monthly === null ? <span>{rate}</span> : <PriceEnding>{rate}</PriceEnding>}</strong>
    {monthly === null && <span>연 결제 <PriceEnding>월 환산</PriceEnding></span>}
  </a>;
}

export function ProfilePriceDetails({tool}: {tool: Tool}) {
  if (getToolPricing(tool.id)) return <><ToolPriceSummary toolId={tool.id}/><p className="metadata">대표 플랜의 USD 기본료입니다. 지역·세금·추가 사용량·좌석 조건에 따라 결제액이 달라집니다.</p></>;
  const priceSource = tool.sourceUrls.find(url => /(?:pricing|plans|billing|subscriptions)/i.test(new URL(url).pathname));
  return <div className="profile-price-facts"><strong><PlanTerms text={tool.pricing}/></strong>
    <a href={priceSource ?? tool.homepage} target="_blank" rel="noreferrer">{priceSource ? '공식 요금 확인' : '공식 제품 정보'} <ArrowUpRight size={13} aria-hidden="true"/></a>
  </div>;
}
