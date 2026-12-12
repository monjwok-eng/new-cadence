'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Loader2, X } from 'lucide-react';
import { CadenceLogo } from '@/components/ui/brand-loader';
import { BillingCycle, PlanTier } from '@/lib/types';

export interface OnboardingPlanSelectionInput {
  planName: PlanTier;
  subscriptionStatus: 'active' | 'trialing';
  actionKey: string;
  enterpriseContact?: { company?: string; notes?: string };
}

interface ChoosePlanStageProps {
  billingCycle: BillingCycle;
  onChangeBillingCycle: (cycle: BillingCycle) => void;
  busyActionKey: string | null;
  defaultCompanyName?: string;
  onSelectPlan: (input: OnboardingPlanSelectionInput) => Promise<void> | void;
}

function CreditsStackIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      color="currentColor"
      className="shrink-0 text-neutral-600"
      aria-hidden="true"
    >
      <path
        d="M3.5767 1.71402C4.88361 1.26163 6.62427 1 8.5 1C10.3757 1 12.1164 1.26163 13.4233 1.71402C14.072 1.93857 14.6685 2.22871 15.1225 2.60032C15.5692 2.9659 16 3.51776 16 4.25V6.00576C16 6.18564 16 6.27558 15.9642 6.34214C15.9359 6.39468 15.8947 6.43592 15.8421 6.46419C15.7756 6.5 15.6837 6.5 15.5 6.5C13.5031 6.5 11.5889 6.77632 10.086 7.29654C9.34635 7.55259 8.56918 7.91433 7.92746 8.43951C7.53926 8.75721 7.07625 9.24386 6.78513 9.90045C6.72098 10.0451 6.68891 10.1175 6.63388 10.15C6.57884 10.1826 6.50741 10.1766 6.36456 10.1645C4.6083 10.0157 3.12662 9.673 2.01286 9.13675C1.79088 9.02987 1.58514 8.91641 1.39569 8.79618C1.21436 8.68112 1.1237 8.62359 1.06185 8.51109C1 8.39858 1 8.27636 1 8.03192V4.25004C1 3.51781 1.43077 2.9659 1.87746 2.60032C2.33153 2.22871 2.928 1.93857 3.5767 1.71402ZM3.14414 4.14807C3.34791 3.98131 3.70334 3.78662 4.23092 3.604C5.27654 3.24205 6.78588 3 8.5 3C10.2141 3 11.7235 3.24205 12.7691 3.604C13.2967 3.78662 13.6521 3.98131 13.8559 4.14807C13.9217 4.20195 13.9217 4.29805 13.8559 4.35193C13.6521 4.51869 13.2967 4.71338 12.7691 4.896C11.7235 5.25795 10.2141 5.5 8.5 5.5C6.78588 5.5 5.27654 5.25795 4.23092 4.896C3.70334 4.71338 3.34791 4.51869 3.14414 4.35193C3.07831 4.29805 3.07831 4.20195 3.14414 4.14807Z"
        fill="currentColor"
        fillRule="evenodd"
      />
      <path
        d="M6.5 12.0516C6.5 11.8759 6.5 11.7881 6.44759 11.7308C6.39518 11.6735 6.30663 11.6656 6.12952 11.6497C4.29374 11.4854 2.66 11.1131 1.36214 10.4883C1.29931 10.458 1.2679 10.4429 1.24756 10.4379C1.13472 10.4103 1.0284 10.4771 1.00434 10.5907C1 10.6112 1 10.644 1 10.7095V13.8304C1 14.0954 1 14.2278 1.07203 14.347C1.14405 14.4663 1.24658 14.5202 1.45164 14.628C1.61214 14.7123 1.78497 14.7924 1.97047 14.8679C3.0317 15.3003 4.42548 15.5546 6.07777 15.6717C6.27437 15.6856 6.37267 15.6925 6.43633 15.6332C6.5 15.5739 6.5 15.4744 6.5 15.2754V12.0516Z"
        fill="currentColor"
      />
      <path
        d="M6.5 17.5801C6.5 17.401 6.5 17.3114 6.44597 17.2537C6.39195 17.196 6.3017 17.1901 6.1212 17.1783C4.30971 17.0595 2.69148 16.7814 1.40453 16.2571C1.29425 16.2121 1.23911 16.1897 1.19986 16.1897C1.11611 16.1898 1.04649 16.2366 1.01483 16.3141C1 16.3505 1 16.4073 1 16.521V19C1 19.7494 1.49085 20.2732 1.92253 20.5872C2.3761 20.9172 2.96813 21.1726 3.60972 21.37C4.39924 21.613 5.34972 21.7938 6.39416 21.898C6.75899 21.9344 6.9414 21.9526 7.00865 21.8574C7.07589 21.7623 6.98834 21.5762 6.81325 21.204C6.62477 20.8034 6.5 20.3357 6.5 19.8002V17.5801Z"
        fill="currentColor"
      />
      <path
        d="M15.5 8C13.6243 8 11.8836 8.26163 10.5767 8.71402C9.928 8.93857 9.33153 9.22871 8.87746 9.60032C8.43077 9.9659 8 10.5178 8 11.25V13.8808C8 14.3335 8 14.5599 8.12455 14.7855C8.24911 15.0111 8.40346 15.1083 8.71216 15.3027C10.2251 16.2552 12.5583 16.7498 15.5001 16.7498C18.4419 16.7498 20.7751 16.2552 22.288 15.3027C22.5966 15.1084 22.7509 15.0112 22.8754 14.7856C23 14.56 23 14.3336 23 13.8808V11.2502C23 10.518 22.5692 9.9659 22.1225 9.60032C21.6685 9.22871 21.072 8.93857 20.4233 8.71402C19.1164 8.26163 17.3757 8 15.5 8ZM11.2309 10.604C10.7033 10.7866 10.3479 10.9813 10.1441 11.1481C10.0783 11.202 10.0783 11.298 10.1441 11.3519C10.3479 11.5187 10.7033 11.7134 11.2309 11.896C12.2765 12.258 13.7859 12.5 15.5 12.5C17.2141 12.5 18.7235 12.258 19.7691 11.896C20.2967 11.7134 20.6521 11.5187 20.8559 11.3519C20.9217 11.298 20.9217 11.202 20.8559 11.1481C20.6521 10.9813 20.2967 10.7866 19.7691 10.604C18.7235 10.242 17.2141 10 15.5 10C13.7859 10 12.2765 10.242 11.2309 10.604Z"
        fill="currentColor"
        fillRule="evenodd"
      />
      <path
        d="M15.5001 18.2498C18.348 18.2498 20.8565 17.8116 22.6917 16.8045C22.8318 16.7276 22.9019 16.6892 22.9509 16.7182C23 16.7473 23 16.8257 23 16.9825V19.8002C23 20.5351 22.5585 21.0816 22.114 21.4374C21.6598 21.8008 21.0641 22.084 20.4168 22.3031C19.1121 22.7447 17.3738 23.0002 15.5 23.0002C13.6262 23.0002 11.8879 22.7447 10.5832 22.3031C9.93591 22.084 9.34016 21.8008 8.88601 21.4374C8.44147 21.0816 8 20.5351 8 19.8002V16.9824C8 16.8256 8 16.7472 8.04906 16.7181C8.09813 16.6891 8.16817 16.7275 8.30826 16.8044C10.1436 17.8115 12.6521 18.2498 15.5001 18.2498Z"
        fill="currentColor"
      />
    </svg>
  );
}

type FeatureIconName =
  | 'database'
  | 'member'
  | 'plug'
  | 'chart'
  | 'clip'
  | 'bolt'
  | 'actions'
  | 'widgets'
  | 'mcp'
  | 'rocket'
  | 'pencil'
  | 'sync'
  | 'headset'
  | 'voice'
  | 'megaphone'
  | 'phone'
  | 'gauge'
  | 'sparkles'
  | 'ticket'
  | 'limit'
  | 'shieldUser'
  | 'key'
  | 'palette'
  | 'audit'
  | 'shieldCheck'
  | 'headsetAlt'
  | 'csm'
  | 'sla';

function FeatureIcon({ name }: { name: FeatureIconName }) {
  const cls = 'shrink-0 text-neutral-500';
  switch (name) {
    case 'database':
      return (
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <ellipse cx="12" cy="5" rx="8" ry="3" stroke="currentColor" strokeWidth="1.5" />
          <path d="M7 10.842C7.60158 11.0229 8.27434 11.1718 9 11.282" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" />
          <path d="M20 12C20 13.6569 16.4183 15 12 15C7.58172 15 4 13.6569 4 12" stroke="currentColor" strokeWidth="1.5" />
          <path d="M7 17.842C7.60158 18.0229 8.27434 18.1718 9 18.282" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" />
          <path d="M20 5V19C20 20.6569 16.4183 22 12 22C7.58172 22 4 20.6569 4 19V5" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
    case 'member':
      return (
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12Z" stroke="currentColor" strokeWidth="1.5" />
          <path d="M14.75 9.5C14.75 11.0188 13.5188 12.25 12 12.25C10.4812 12.25 9.25 11.0188 9.25 9.5C9.25 7.98122 10.4812 6.75 12 6.75C13.5188 6.75 14.75 7.98122 14.75 9.5Z" stroke="currentColor" strokeWidth="1.5" />
          <path d="M5.49994 19.0001L6.06034 18.0194C6.95055 16.4616 8.60727 15.5001 10.4016 15.5001H13.5983C15.3926 15.5001 17.0493 16.4616 17.9395 18.0194L18.4999 19.0001" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
        </svg>
      );
    case 'plug':
      return (
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M15.5 2V6M8.5 6V2" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
          <path d="M6.00446 7.61331C5.93719 6.74273 6.63957 6 7.53014 6H16.4699C17.3604 6 18.0628 6.74273 17.9955 7.61331L17.8117 9.99197C17.6796 11.7019 17.1011 13.3498 16.132 14.7773L15.5312 15.6622C14.9638 16.4979 14.0077 17 12.9838 17H11.0162C9.99228 17 9.03617 16.4979 8.46881 15.6622L7.86803 14.7773C6.89885 13.3498 6.32041 11.7019 6.18827 9.99197L6.00446 7.61331Z" stroke="currentColor" strokeWidth="1.5" />
          <path d="M12 17V22" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
          <path d="M11 9H13" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
        </svg>
      );
    case 'chart':
      return (
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M7 18V16M12 18V15M17 18V13M2.5 12C2.5 7.52166 2.5 5.28249 3.89124 3.89124C5.28249 2.5 7.52166 2.5 12 2.5C16.4783 2.5 18.7175 2.5 20.1088 3.89124C21.5 5.28249 21.5 7.52166 21.5 12C21.5 16.4783 21.5 18.7175 20.1088 20.1088C18.7175 21.5 16.4783 21.5 12 21.5C7.52166 21.5 5.28249 21.5 3.89124 20.1088C2.5 18.7175 2.5 16.4783 2.5 12Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
          <path d="M5.99219 11.4863C8.14729 11.5581 13.0341 11.2328 15.8137 6.82132M13.9923 6.28835L15.8678 5.98649C16.0964 5.95738 16.432 6.13785 16.5145 6.35298L17.0104 7.99142" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
        </svg>
      );
    case 'clip':
      return (
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M5.82338 12L4.27922 10.4558C2.57359 8.75022 2.57359 5.98485 4.27922 4.27922C5.98485 2.57359 8.75022 2.57359 10.4558 4.27922L19.7208 13.5442C21.4264 15.2498 21.4264 18.0152 19.7208 19.7208C18.0152 21.4264 15.2498 21.4264 13.5442 19.7208L10.0698 16.2464C9.00379 15.1804 9.00379 13.4521 10.0698 12.386C11.1358 11.32 12.8642 11.32 13.9302 12.386L15.8604 14.3162" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
        </svg>
      );
    case 'bolt':
      return (
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M9 2L9 5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
          <path d="M15 2L15 5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
          <path d="M12 18L12 22" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
          <path d="M12.6939 8.5L10.6029 10.6749C10.3788 10.9079 10.5394 11.2433 10.9048 11.3053L13.0952 11.6773C13.4848 11.7434 13.6334 12.1147 13.361 12.3413L10.7666 14.5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
          <path d="M14.3066 5L9.69342 5C7.5551 5 6.48594 5 5.89527 5.69774C5.3046 6.39548 5.46717 7.46639 5.79232 9.60823L6.31604 13.0581C6.83606 16.4836 8.28588 18 12 18C15.7141 18 17.1639 16.4836 17.684 13.0581L18.2077 9.60823C18.5328 7.46639 18.6954 6.39548 18.1047 5.69774C17.5141 5 16.4449 5 14.3066 5Z" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
    case 'actions':
      return (
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M6.19351 11.3965L12.192 3.31186C12.6611 2.67957 13.5405 3.07311 13.5405 3.91536V10.1729C13.5405 10.6775 13.8853 11.0865 14.3107 11.0865H17.2283C17.891 11.0865 18.2443 12.0134 17.8065 12.6035L11.808 20.6881C11.3389 21.3204 10.4595 20.9269 10.4595 20.0846V13.8271C10.4595 13.3225 10.1147 12.9135 9.68931 12.9135H6.77173C6.10895 12.9135 5.75566 11.9866 6.19351 11.3965Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
        </svg>
      );
    case 'widgets':
      return (
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M13.6903 19.4567C13.5 18.9973 13.5 18.4149 13.5 17.25C13.5 16.0851 13.5 15.5027 13.6903 15.0433C13.944 14.4307 14.4307 13.944 15.0433 13.6903C15.5027 13.5 16.0851 13.5 17.25 13.5C18.4149 13.5 18.9973 13.5 19.4567 13.6903C20.0693 13.944 20.556 14.4307 20.8097 15.0433C21 15.5027 21 16.0851 21 17.25C21 18.4149 21 18.9973 20.8097 19.4567C20.556 20.0693 20.0693 20.556 19.4567 20.8097C18.9973 21 18.4149 21 17.25 21C16.0851 21 15.5027 21 15.0433 20.8097C14.4307 20.556 13.944 20.0693 13.6903 19.4567Z" stroke="currentColor" strokeLinecap="square" strokeLinejoin="round" strokeWidth="1.5" />
          <path d="M13.6903 8.95671C13.5 8.49728 13.5 7.91485 13.5 6.75C13.5 5.58515 13.5 5.00272 13.6903 4.54329C13.944 3.93072 14.4307 3.44404 15.0433 3.1903C15.5027 3 16.0851 3 17.25 3C18.4149 3 18.9973 3 19.4567 3.1903C20.0693 3.44404 20.556 3.93072 20.8097 4.54329C21 5.00272 21 5.58515 21 6.75C21 7.91485 21 8.49728 20.8097 8.95671C20.556 9.56928 20.0693 10.056 19.4567 10.3097C18.9973 10.5 18.4149 10.5 17.25 10.5C16.0851 10.5 15.5027 10.5 15.0433 10.3097C14.4307 10.056 13.944 9.56928 13.6903 8.95671Z" stroke="currentColor" strokeLinecap="square" strokeLinejoin="round" strokeWidth="1.5" />
          <path d="M3.1903 19.4567C3 18.9973 3 18.4149 3 17.25C3 16.0851 3 15.5027 3.1903 15.0433C3.44404 14.4307 3.93072 13.944 4.54329 13.6903C5.00272 13.5 5.58515 13.5 6.75 13.5C7.91485 13.5 8.49728 13.5 8.95671 13.6903C9.56928 13.944 10.056 14.4307 10.3097 15.0433C10.5 15.5027 10.5 16.0851 10.5 17.25C10.5 18.4149 10.5 18.9973 10.3097 19.4567C10.056 20.0693 9.56928 20.556 8.95671 20.8097C8.49728 21 7.91485 21 6.75 21C5.58515 21 5.00272 21 4.54329 20.8097C3.93072 20.556 3.44404 20.0693 3.1903 19.4567Z" stroke="currentColor" strokeLinecap="square" strokeLinejoin="round" strokeWidth="1.5" />
          <path d="M3.1903 8.95671C3 8.49728 3 7.91485 3 6.75C3 5.58515 3 5.00272 3.1903 4.54329C3.44404 3.93072 3.93072 3.44404 4.54329 3.1903C5.00272 3 5.58515 3 6.75 3C7.91485 3 8.49728 3 8.95671 3.1903C9.56928 3.44404 10.056 3.93072 10.3097 4.54329C10.5 5.00272 10.5 5.58515 10.5 6.75C10.5 7.91485 10.5 8.49728 10.3097 8.95671C10.056 9.56928 9.56928 10.056 8.95671 10.3097C8.49728 10.5 7.91485 10.5 6.75 10.5C5.58515 10.5 5.00272 10.5 4.54329 10.3097C3.93072 10.056 3.44404 9.56928 3.1903 8.95671Z" stroke="currentColor" strokeLinecap="square" strokeLinejoin="round" strokeWidth="1.5" />
        </svg>
      );
    case 'mcp':
      return (
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M3.49994 11.7501L11.6717 3.57855C12.7762 2.47398 14.5672 2.47398 15.6717 3.57855C16.7762 4.68312 16.7762 6.47398 15.6717 7.57855M15.6717 7.57855L9.49994 13.7501M15.6717 7.57855C16.7762 6.47398 18.5672 6.47398 19.6717 7.57855C20.7762 8.68312 20.7762 10.474 19.6717 11.5785L12.7072 18.543C12.3167 18.9335 12.3167 19.5667 12.7072 19.9572L13.9999 21.2499" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
          <path d="M17.4999 9.74921L11.3282 15.921C10.2237 17.0255 8.43272 17.0255 7.32822 15.921C6.22373 14.8164 6.22373 13.0255 7.32822 11.921L13.4999 5.74939" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
        </svg>
      );
    case 'rocket':
      return (
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M4.51255 19.4866C7.02498 21.8794 10.016 20.9223 11.2124 19.9532C11.8314 19.4518 12.1097 19.1277 12.3489 18.8884C13.1864 18.1107 13.1326 17.3331 12.5882 16.711C12.3704 16.462 10.9731 15.1198 9.63313 13.7439C8.93922 13.0499 8.46066 12.5595 8.05149 12.1647C7.50354 11.6185 7.02499 10.9922 6.30715 11.0101C5.64913 11.0101 5.17057 11.5904 4.57237 12.1886C3.88422 12.8767 3.37598 13.7439 3.19652 14.5216C2.65814 16.7947 3.49562 18.4098 4.51255 19.4866ZM4.51255 19.4866L2.00012 21.999" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" />
          <path d="M19.4867 4.51472C16.9736 2.12078 13.9929 3.09593 12.7962 4.06548C12.177 4.56712 11.8987 4.89138 11.6593 5.13078C10.8216 5.90881 10.8755 6.68683 11.42 7.30926C11.4983 7.39881 11.7292 7.62975 12.055 7.95281M19.4867 4.51472C20.504 5.59199 21.3528 7.22547 20.8142 9.49971C20.6347 10.2777 20.1264 11.1453 19.438 11.8338C18.8397 12.4323 18.361 13.0128 17.7028 13.0128C16.9847 13.0308 16.6121 12.5115 16.064 11.9651M19.4867 4.51472L21.9999 2.0011M16.064 11.9651C15.6547 11.5701 15.07 10.9721 14.3759 10.2777C13.5175 9.39612 12.6355 8.52831 12.055 7.95281M16.064 11.9651L14.5024 13.4896M10.5114 9.50609L12.055 7.95281" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" />
        </svg>
      );
    case 'pencil':
      return (
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M3.49977 18.9853V20.5H5.01449C6.24074 20.5 6.85387 20.5 7.40518 20.2716C7.9565 20.0433 8.39004 19.6097 9.25713 18.7426L19.1211 8.87868C20.0037 7.99612 20.4449 7.55483 20.4937 7.01325C20.5018 6.92372 20.5018 6.83364 20.4937 6.74411C20.4449 6.20253 20.0037 5.76124 19.1211 4.87868C18.2385 3.99612 17.7972 3.55483 17.2557 3.50605C17.1661 3.49798 17.0761 3.49798 16.9865 3.50605C16.4449 3.55483 16.0037 3.99612 15.1211 4.87868L5.25713 14.7426C4.39004 15.6097 3.9565 16.0433 3.72813 16.5946C3.49977 17.1459 3.49977 17.759 3.49977 18.9853Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
          <path d="M13.5 6.5L17.5 10.5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
        </svg>
      );
    case 'sync':
      return (
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M16.9767 19.5C19.4017 17.8876 21 15.1305 21 12C21 7.02944 16.9706 3 12 3C11.3126 3 10.6432 3.07706 10 3.22302M16.9767 19.5V16M16.9767 19.5H20.5M7 4.51555C4.58803 6.13007 3 8.87958 3 12C3 16.9706 7.02944 21 12 21C12.6874 21 13.3568 20.9229 14 20.777M7 4.51555V8M7 4.51555H3.5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
        </svg>
      );
    case 'headset':
      return (
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M17 11.8045C17 11.4588 17 11.286 17.052 11.132C17.2032 10.6844 17.6018 10.5108 18.0011 10.3289C18.45 10.1244 18.6744 10.0222 18.8968 10.0042C19.1493 9.98378 19.4022 10.0382 19.618 10.1593C19.9041 10.3198 20.1036 10.6249 20.3079 10.873C21.2513 12.0188 21.7229 12.5918 21.8955 13.2236C22.0348 13.7334 22.0348 14.2666 21.8955 14.7764C21.6438 15.6979 20.8485 16.4704 20.2598 17.1854C19.9587 17.5511 19.8081 17.734 19.618 17.8407C19.4022 17.9618 19.1493 18.0162 18.8968 17.9958C18.6744 17.9778 18.45 17.8756 18.0011 17.6711C17.6018 17.4892 17.2032 17.3156 17.052 16.868C17 16.714 17 16.5412 17 16.1955V11.8045Z" stroke="currentColor" strokeWidth="1.5" />
          <path d="M7 11.8046C7 11.3694 6.98778 10.9782 6.63591 10.6722C6.50793 10.5609 6.33825 10.4836 5.99891 10.329C5.55001 10.1246 5.32556 10.0224 5.10316 10.0044C4.43591 9.9504 4.07692 10.4058 3.69213 10.8732C2.74875 12.019 2.27706 12.5919 2.10446 13.2237C1.96518 13.7336 1.96518 14.2668 2.10446 14.7766C2.3562 15.6981 3.15152 16.4705 3.74021 17.1856C4.11129 17.6363 4.46577 18.0475 5.10316 17.996C5.32556 17.978 5.55001 17.8757 5.99891 17.6713C6.33825 17.5167 6.50793 17.4394 6.63591 17.3281C6.98778 17.0221 7 16.631 7 16.1957V11.8046Z" stroke="currentColor" strokeWidth="1.5" />
          <path d="M20 10.5V9C20 5.13401 16.4183 2 12 2C7.58172 2 4 5.13401 4 9V10.5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
          <path d="M20 17.5C20 22 16 22 12 22" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
        </svg>
      );
    case 'voice':
      return (
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M9 3V21" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
          <path d="M6 7V17" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
          <path d="M12 6V18" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
          <path d="M15 9L15 15" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
          <path d="M18 7L18 17" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
          <path d="M21 11L21 13" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
          <path d="M3 11L3 13" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
        </svg>
      );
    case 'megaphone':
      return (
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M14.9263 2.91103L8.27352 6.10452C7.76151 6.35029 7.21443 6.41187 6.65675 6.28693C6.29177 6.20517 6.10926 6.16429 5.9623 6.14751C4.13743 5.93912 3 7.38342 3 9.04427V9.95573C3 11.6166 4.13743 13.0609 5.9623 12.8525C6.10926 12.8357 6.29178 12.7948 6.65675 12.7131C7.21443 12.5881 7.76151 12.6497 8.27352 12.8955L14.9263 16.089C16.4534 16.8221 17.217 17.1886 18.0684 16.9029C18.9197 16.6172 19.2119 16.0041 19.7964 14.778C21.4012 11.4112 21.4012 7.58885 19.7964 4.22196C19.2119 2.99586 18.9197 2.38281 18.0684 2.0971C17.217 1.8114 16.4534 2.17794 14.9263 2.91103Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
          <path d="M11.4581 20.7709L9.96674 22C6.60515 19.3339 7.01583 18.0625 7.01583 13H8.14966C8.60978 15.8609 9.69512 17.216 11.1927 18.197C12.1152 18.8012 12.3054 20.0725 11.4581 20.7709Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
          <path d="M7.5 12.5V6.5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
        </svg>
      );
    case 'phone':
      return (
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M4.91186 10.5413L7.55229 7.90088C8.09091 7.36227 8.27728 6.56642 8.05944 5.83652C7.8891 5.26577 7.69718 4.57964 7.56961 3.99292C7.45162 3.45027 6.97545 3 6.42012 3H4.91186C3.8012 3 2.88911 3.90384 3.01094 5.0078C3.93709 13.3996 10.6004 20.0629 18.9922 20.9891C20.0962 21.1109 21 20.1988 21 19.0881V17.5799C21 17.0246 20.5479 16.569 20.0015 16.4696C19.3988 16.36 18.7611 16.1804 18.2276 16.0103C17.4611 15.7659 16.6091 15.9377 16.0403 16.5065L13.4587 19.0881" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
        </svg>
      );
    case 'gauge':
      return (
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M13.5 13L17 9M14 15C14 16.1046 13.1046 17 12 17C10.8954 17 10 16.1046 10 15C10 13.8954 10.8954 13 12 13C13.1046 13 14 13.8954 14 15Z" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" />
          <path d="M6 12C6 8.68629 8.68629 6 12 6C13.0929 6 14.1175 6.29218 15 6.80269" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" />
          <path d="M2.50006 12.0001C2.50006 7.52172 2.50006 5.28255 3.8913 3.8913C5.28255 2.50006 7.52172 2.50006 12.0001 2.50006C16.4784 2.50006 18.7176 2.50006 20.1088 3.8913C21.5001 5.28255 21.5001 7.52172 21.5001 12.0001C21.5001 16.4784 21.5001 18.7176 20.1088 20.1088C18.7176 21.5001 16.4784 21.5001 12.0001 21.5001C7.52172 21.5001 5.28255 21.5001 3.8913 20.1088C2.50006 18.7176 2.50006 16.4784 2.50006 12.0001Z" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
    case 'sparkles':
      return (
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M15 2L15.5387 4.39157C15.9957 6.42015 17.5798 8.00431 19.6084 8.46127L22 9L19.6084 9.53873C17.5798 9.99569 15.9957 11.5798 15.5387 13.6084L15 16L14.4613 13.6084C14.0043 11.5798 12.4202 9.99569 10.3916 9.53873L8 9L10.3916 8.46127C12.4201 8.00431 14.0043 6.42015 14.4613 4.39158L15 2Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.5" />
          <path d="M7 12L7.38481 13.7083C7.71121 15.1572 8.84275 16.2888 10.2917 16.6152L12 17L10.2917 17.3848C8.84275 17.7112 7.71121 18.8427 7.38481 20.2917L7 22L6.61519 20.2917C6.28879 18.8427 5.15725 17.7112 3.70827 17.3848L2 17L3.70827 16.6152C5.15725 16.2888 6.28879 15.1573 6.61519 13.7083L7 12Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.5" />
        </svg>
      );
    case 'ticket':
      return (
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M2.46433 9.34375C2.21579 9.34375 1.98899 9.14229 2.00041 8.87895C2.06733 7.33687 2.25481 6.33298 2.78008 5.53884C3.08228 5.08196 3.45765 4.68459 3.88923 4.36468C5.05575 3.5 6.70139 3.5 9.99266 3.5H14.0074C17.2986 3.5 18.9443 3.5 20.1108 4.36468C20.5424 4.68459 20.9177 5.08196 21.2199 5.53884C21.7452 6.33289 21.9327 7.33665 21.9996 8.87843C22.011 9.14208 21.7839 9.34375 21.5351 9.34375C20.1493 9.34375 19.0259 10.533 19.0259 12C19.0259 13.467 20.1493 14.6562 21.5351 14.6562C21.7839 14.6562 22.011 14.8579 21.9996 15.1216C21.9327 16.6634 21.7452 17.6671 21.2199 18.4612C20.9177 18.918 20.5424 19.3154 20.1108 19.6353C18.9443 20.5 17.2986 20.5 14.0074 20.5H9.99266C6.70139 20.5 5.05575 20.5 3.88923 19.6353C3.45765 19.3154 3.08228 18.918 2.78008 18.4612C2.25481 17.667 2.06733 16.6631 2.00041 15.1211C1.98899 14.8577 2.21579 14.6562 2.46433 14.6562C3.85012 14.6562 4.97352 13.467 4.97352 12C4.97352 10.533 3.85012 9.34375 2.46433 9.34375Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.5" />
          <path d="M9 3.5L9 20.5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
        </svg>
      );
    case 'limit':
      return (
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
          <path d="M16 11.5C16 11.5 13.054 7.50001 12 7.5C10.9459 7.49999 8 11.5 8 11.5M12 8V16.5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
        </svg>
      );
    case 'shieldUser':
      return (
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M18.7088 3.49534C16.8165 2.55382 14.5009 2 12 2C9.4991 2 7.1835 2.55382 5.29116 3.49534C4.36318 3.95706 3.89919 4.18792 3.4496 4.91378C3 5.63965 3 6.34248 3 7.74814V11.2371C3 16.9205 7.54236 20.0804 10.173 21.4338C10.9067 21.8113 11.2735 22 12 22C12.7265 22 13.0933 21.8113 13.8269 21.4338C16.4576 20.0804 21 16.9205 21 11.2371L21 7.74814C21 6.34249 21 5.63966 20.5504 4.91378C20.1008 4.18791 19.6368 3.95706 18.7088 3.49534Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
          <path d="M8.5 14.4984C8.5 12.5654 10.067 10.9984 12 10.9984C13.933 10.9984 15.5 12.5654 15.5 14.4984M14 9C14 10.1046 13.1046 11 12 11C10.8954 11 10 10.1046 10 9C10 7.89543 10.8954 7 12 7C13.1046 7 14 7.89543 14 9Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
        </svg>
      );
    case 'key':
      return (
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M15.5 14.5C18.8137 14.5 21.5 11.8137 21.5 8.5C21.5 5.18629 18.8137 2.5 15.5 2.5C12.1863 2.5 9.5 5.18629 9.5 8.5C9.5 9.38041 9.68962 10.2165 10.0303 10.9697L2.5 18.5V21.5H5.5V19.5H7.5V17.5H9.5L13.0303 13.9697C13.7835 14.3104 14.6196 14.5 15.5 14.5Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
          <path d="M17.5 6.5L16.5 7.5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
        </svg>
      );
    case 'palette':
      return (
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22C12.8417 22 14 22.1163 14 21C14 20.391 13.6832 19.9212 13.3686 19.4544C12.9082 18.7715 12.4523 18.0953 13 17C13.6667 15.6667 14.7778 15.6667 16.4815 15.6667C17.3334 15.6667 18.3334 15.6667 19.5 15.5C21.601 15.1999 22 13.9084 22 12Z" stroke="currentColor" strokeWidth="1.5" />
          <path d="M7 15.002L7.00868 14.9996" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
          <circle cx="9.5" cy="8.5" r="1.5" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="16.5" cy="9.5" r="1.5" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
    case 'audit':
      return (
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M20 13V10.6569C20 9.83935 20 9.4306 19.8478 9.06306C19.6955 8.69552 19.4065 8.40649 18.8284 7.82843L14.0919 3.09188C13.593 2.593 13.3436 2.34355 13.0345 2.19575C12.9702 2.165 12.9044 2.13772 12.8372 2.11401C12.5141 2 12.1614 2 11.4558 2C8.21082 2 6.58831 2 5.48933 2.88607C5.26731 3.06508 5.06508 3.26731 4.88607 3.48933C4 4.58831 4 6.21082 4 9.45584V14C4 17.7712 4 19.6569 5.17157 20.8284C6.23467 21.8915 7.8857 21.99 11 21.9991M13 2.5V3C13 5.82843 13 7.24264 13.8787 8.12132C14.7574 9 16.1716 9 19 9H19.5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
          <path d="M20 22L17.8529 19.8529M17.8529 19.8529C17.9675 19.7384 18.0739 19.6158 18.1714 19.486C18.602 18.913 18.8571 18.2006 18.8571 17.4286C18.8571 15.535 17.3221 14 15.4286 14C13.535 14 12 15.535 12 17.4286C12 19.3221 13.535 20.8571 15.4286 20.8571C16.3753 20.8571 17.2325 20.4734 17.8529 19.8529Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
        </svg>
      );
    case 'shieldCheck':
      return (
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M18.7088 3.49534C16.8165 2.55382 14.5009 2 12 2C9.4991 2 7.1835 2.55382 5.29116 3.49534C4.36318 3.95706 3.89919 4.18792 3.4496 4.91378C3 5.63965 3 6.34248 3 7.74814V11.2371C3 16.9205 7.54236 20.0804 10.173 21.4338C10.9067 21.8113 11.2735 22 12 22C12.7265 22 13.0933 21.8113 13.8269 21.4338C16.4576 20.0804 21 16.9205 21 11.2371L21 7.74814C21 6.34249 21 5.63966 20.5504 4.91378C20.1008 4.18791 19.6368 3.95706 18.7088 3.49534Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
          <path d="M9 11.5C9 11.5 10.4079 11.7519 11 13.5C11 13.5 12.5 10.5 15 9.5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
        </svg>
      );
    case 'headsetAlt':
      return (
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M15 12C15 10.8954 15.8954 10 17 10C19.2091 10 21 11.7909 21 14C21 16.2091 19.2091 18 17 18C15.8954 18 15 17.1046 15 16V12Z" stroke="currentColor" strokeWidth="1.5" />
          <path d="M9 12C9 10.8954 8.10457 10 7 10C4.79086 10 3 11.7909 3 14C3 16.2091 4.79086 18 7 18C8.10457 18 9 17.1046 9 16V12Z" stroke="currentColor" strokeWidth="1.5" />
          <path d="M3 14V11C3 6.02944 7.02944 2 12 2C16.9706 2 21 6.02944 21 11V15.8462C21 17.8545 21 18.8586 20.6476 19.6417C20.2465 20.5329 19.5329 21.2465 18.6417 21.6476C17.8586 22 16.8545 22 14.8462 22H12" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
        </svg>
      );
    case 'csm':
      return (
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M15 8C15 5.23858 12.7614 3 10 3C7.23858 3 5 5.23858 5 8C5 10.7614 7.23858 13 10 13C12.7614 13 15 10.7614 15 8Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
          <path d="M3 20C3 16.134 6.13401 13 10 13C11.275 13 12.4704 13.3409 13.5 13.9365" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
          <path d="M18.1047 14.5055L18.7206 15.7475C18.8046 15.9204 19.0286 16.0862 19.2175 16.118L20.3339 16.305C21.0478 16.425 21.2158 16.9472 20.7014 17.4624L19.8335 18.3374C19.6865 18.4856 19.606 18.7715 19.6515 18.9761L19.9 20.0594C20.096 20.9168 19.6445 21.2485 18.8921 20.8004L17.8457 20.1758C17.6567 20.0629 17.3453 20.0629 17.1528 20.1758L16.1064 20.8004C15.3575 21.2485 14.9025 20.9133 15.0985 20.0594L15.347 18.9761C15.3925 18.7715 15.312 18.4856 15.165 18.3374L14.2971 17.4624C13.7861 16.9472 13.9506 16.425 14.6646 16.305L15.7809 16.118C15.9664 16.0862 16.1904 15.9204 16.2744 15.7475L16.8903 14.5055C17.2263 13.8315 17.7722 13.8315 18.1047 14.5055Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
        </svg>
      );
    case 'sla':
      return (
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M14.9805 7.01556C14.9805 7.01556 15.4805 7.51556 15.9805 8.51556C15.9805 8.51556 17.5687 6.01556 18.9805 5.51556" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
          <path d="M9.99491 2.02134C7.49644 1.91556 5.56618 2.20338 5.56618 2.20338C4.34733 2.29053 2.01152 2.97385 2.01154 6.96454C2.01156 10.9213 1.9857 15.7993 2.01154 17.7439C2.01154 18.932 2.74716 21.7033 5.29332 21.8518C8.38816 22.0324 13.9628 22.0708 16.5205 21.8518C17.2052 21.8132 19.4847 21.2757 19.7732 18.7956C20.0721 16.2263 20.0126 14.4407 20.0126 14.0157" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
          <path d="M21.9999 7.01556C21.9999 9.77698 19.7592 12.0156 16.9951 12.0156C14.231 12.0156 11.9903 9.77698 11.9903 7.01556C11.9903 4.25414 14.231 2.01556 16.9951 2.01556C19.7592 2.01556 21.9999 4.25414 21.9999 7.01556Z" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" />
          <path d="M6.98053 13.0156H10.9805" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" />
          <path d="M6.98053 17.0156H14.9805" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" />
        </svg>
      );
  }
}

interface PlanFeatureRow {
  label: string;
  icon: FeatureIconName;
  dotted?: boolean;
  hint?: string;
}

const HOBBY_FEATURES: PlanFeatureRow[] = [
  {
    label: 'Access to advanced models',
    icon: 'database',
    dotted: true,
    hint: 'Fast, accurate models tuned for everyday customer questions.',
  },
  { label: '2 members', icon: 'member' },
  {
    label: 'Integrations',
    icon: 'plug',
    dotted: true,
    hint: 'Connect your website embed and core workspace workflows.',
  },
  { label: 'Basic analytics', icon: 'chart' },
  { label: 'Attachments', icon: 'clip' },
];

const BASIC_FEATURES: PlanFeatureRow[] = [
  {
    label: 'Access to frontier models',
    icon: 'database',
    dotted: true,
    hint: 'Access top reasoning models for nuanced responses and tool calling.',
  },
  {
    label: 'Unlimited members, no seat fees',
    icon: 'member',
    dotted: true,
    hint: 'Invite your entire support and operations team with zero per-seat fees.',
  },
  {
    label: 'Advanced integrations',
    icon: 'bolt',
    dotted: true,
    hint: 'Connect Slack, Zendesk, Calendly, webhooks, and CRM tools.',
  },
  {
    label: 'Actions & Procedures',
    icon: 'actions',
    dotted: true,
    hint: 'Trigger API actions, bookings, and custom automated procedures.',
  },
  {
    label: 'Widgets',
    icon: 'widgets',
    dotted: true,
    hint: 'Render interactive structured cards and forms inside visitor chats.',
  },
  {
    label: 'MCP',
    icon: 'mcp',
    dotted: true,
    hint: 'Connect external Model Context Protocol servers securely.',
  },
  { label: 'API access', icon: 'rocket' },
  {
    label: 'Personalization',
    icon: 'pencil',
    dotted: true,
    hint: 'Customize branding, voice tone, instructions, and UI colors.',
  },
  {
    label: 'Auto-resync agents',
    icon: 'sync',
    dotted: true,
    hint: 'Keep website knowledge sources automatically refreshed on schedule.',
  },
  {
    label: 'Helpdesk',
    icon: 'headset',
    dotted: true,
    hint: 'Seamless human escalation policies and live team handoff notifications.',
  },
  { label: 'Voice', icon: 'voice' },
  { label: 'Outbound campaigns', icon: 'megaphone' },
  {
    label: 'Telephony',
    icon: 'phone',
    dotted: true,
    hint: 'Route phone calls and inbound voice experiences directly to your agent.',
  },
];

const BUSINESS_FEATURES: PlanFeatureRow[] = [
  {
    label: 'Advanced analytics',
    icon: 'gauge',
    dotted: true,
    hint: 'Deep insights into resolution rates, lead capture, and visitor intent.',
  },
  {
    label: 'Sources suggestions',
    icon: 'sparkles',
    dotted: true,
    hint: 'Automatic recommendations for knowledge gaps and FAQ additions.',
  },
  {
    label: 'Tickets and Zendesk macros as sources',
    icon: 'ticket',
    dotted: true,
    hint: 'Train your agent directly from past support tickets and macros.',
  },
];

const ENTERPRISE_FEATURES: PlanFeatureRow[] = [
  { label: 'Higher limits', icon: 'limit' },
  {
    label: 'Flexible billing',
    icon: 'sync',
    dotted: true,
    hint: 'Annual invoicing, custom payment terms, and multi-workspace consolidation.',
  },
  { label: 'Custom roles & permissions', icon: 'shieldUser' },
  { label: 'SSO', icon: 'key' },
  { label: 'White-labeling', icon: 'palette' },
  { label: 'Audit logs', icon: 'audit' },
  { label: 'HIPAA-eligible', icon: 'shieldCheck' },
  { label: 'Priority support', icon: 'headsetAlt' },
  { label: 'Success manager (CSM)', icon: 'csm' },
  { label: 'SLAs', icon: 'sla' },
];

export function ChoosePlanStage({
  billingCycle,
  onChangeBillingCycle,
  busyActionKey,
  defaultCompanyName = '',
  onSelectPlan,
}: ChoosePlanStageProps) {
  const [enterpriseOpen, setEnterpriseOpen] = useState(false);
  const [companyName, setCompanyName] = useState(defaultCompanyName);
  const [notes, setNotes] = useState('');

  const isYearly = billingCycle === 'yearly';
  const isBusy = busyActionKey !== null;

  const plans = [
    {
      tierId: 'Starter' as PlanTier,
      title: 'Hobby',
      accentColor: '#3b82f6',
      popular: false,
      monthlyPrice: '$40',
      yearlyPrice: '$32',
      creditsLabel: '700 msg credits /m',
      primaryVariant: 'outline' as const,
      featuresHeading: null as string | null,
      features: HOBBY_FEATURES,
    },
    {
      tierId: 'Basic' as PlanTier,
      title: 'Basic',
      accentColor: '#d946ef',
      popular: true,
      monthlyPrice: '$150',
      yearlyPrice: '$120',
      creditsLabel: '4,000 msg credits /m',
      primaryVariant: 'solid' as const,
      featuresHeading: 'Everything in Hobby, plus',
      features: BASIC_FEATURES,
    },
    {
      tierId: 'Business' as PlanTier,
      title: 'Business',
      accentColor: '#f59e0b',
      popular: false,
      monthlyPrice: '$500',
      yearlyPrice: '$400',
      creditsLabel: '15,000 msg credits /m',
      primaryVariant: 'outline' as const,
      featuresHeading: 'Everything in Basic, plus',
      features: BUSINESS_FEATURES,
    },
  ];

  const handleEnterpriseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnterpriseOpen(false);
    await onSelectPlan({
      planName: 'Enterprise',
      subscriptionStatus: 'active',
      actionKey: 'Enterprise-contact',
      enterpriseContact: {
        company: companyName.trim() || defaultCompanyName || 'Enterprise Workspace',
        notes:
          notes.trim() ||
          'Requested custom Enterprise solutions during onboarding.',
      },
    });
  };

  return (
    <main className="min-h-screen bg-[#fafafa] py-12 text-neutral-900">
      <div className="mx-auto flex w-[1160px] max-w-full flex-col gap-6 px-4 lg:px-0">
        {/* Header Logo */}
        <header className="flex items-center justify-between">
          <Link aria-label="Cadence home" href="/" className="inline-flex items-center">
            <CadenceLogo className="h-7 w-auto" />
          </Link>
          {isBusy && (
            <div
              role="status"
              aria-live="polite"
              className="inline-flex items-center gap-2 rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 shadow-xs"
            >
              <Loader2 className="h-3.5 w-3.5 animate-spin text-neutral-900" />
              <span>Creating your chatbot &amp; knowledge base...</span>
            </div>
          )}
        </header>

        {/* Title & Yearly Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="font-semibold text-[28px] leading-[1.3] tracking-[-0.04em] text-[#171717]">
            Choose your plan
          </h1>

          <div className="flex items-center gap-2 px-3 py-2">
            <button
              type="button"
              role="switch"
              aria-checked={isYearly}
              id="billing-yearly"
              aria-label="Bill yearly"
              disabled={isBusy}
              onClick={() => onChangeBillingCycle(isYearly ? 'monthly' : 'yearly')}
              className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border border-transparent p-0.5 shadow-xs transition-colors outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50 ${
                isYearly ? 'bg-emerald-500' : 'bg-neutral-300'
              }`}
            >
              <span
                className={`pointer-events-none block size-4 rounded-full bg-white shadow-xs transition-transform ${
                  isYearly ? 'translate-x-4' : 'translate-x-0'
                }`}
              />
            </button>
            <label
              htmlFor="billing-yearly"
              className="flex cursor-pointer items-center gap-1.5 select-none"
            >
              <span className="text-[16px] font-medium text-[#171717]">Yearly</span>
              <span className="inline-flex w-fit shrink-0 items-center rounded-[4px] border border-[#f97316] px-1.5 py-0.5 text-[12px] font-medium tracking-[-0.01em] text-[#f97316]">
                20% off
              </span>
            </label>
          </div>
        </div>

        {/* Connected 4-Column Pricing Matrix */}
        <div className="flex flex-col divide-y divide-neutral-200 overflow-hidden rounded-xl border border-neutral-200 bg-white lg:grid lg:auto-cols-fr lg:grid-flow-col lg:grid-rows-[auto_1fr] lg:divide-x lg:divide-y-0">
          {plans.map((plan) => {
            const trialKey = `${plan.tierId}-trial`;
            const buyKey = `${plan.tierId}-buy`;
            const displayPrice = isYearly ? plan.yearlyPrice : plan.monthlyPrice;

            return (
              <div
                key={plan.tierId}
                className="flex flex-col bg-white lg:row-span-2 lg:grid lg:grid-rows-[subgrid]"
              >
                <div className="flex flex-col gap-3 p-3">
                  <div
                    aria-hidden="true"
                    className="h-1.5 w-full shrink-0"
                    style={{ background: plan.accentColor }}
                  />

                  <div className="flex flex-1 flex-col gap-5 px-2 pt-3">
                    <div className="flex flex-col gap-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[16px] font-semibold tracking-[-0.02em] text-neutral-900">
                          {plan.title}
                        </span>
                        {plan.popular && (
                          <span className="inline-flex w-fit shrink-0 items-center rounded-[4px] bg-[#171717] px-1.5 py-0.5 text-[12px] font-medium tracking-[-0.01em] text-white">
                            Popular
                          </span>
                        )}
                      </div>

                      <div className="flex flex-col">
                        <div className="flex items-end gap-2">
                          <span className="relative inline-flex text-[28px] font-medium leading-[1.3] tracking-[-0.04em] text-[#171717] tabular-nums">
                            {displayPrice}
                          </span>
                          <div className="flex flex-col pb-1 text-[12px] tracking-[-0.01em]">
                            <span className="font-medium leading-[1.3] text-neutral-600">
                              /m
                            </span>
                            <span className="font-normal leading-[1.3] text-neutral-500">
                              {isYearly ? 'billed yearly' : 'billed monthly'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <CreditsStackIcon />
                      <span className="text-[14px] font-medium tracking-[-0.02em] text-neutral-600">
                        {plan.creditsLabel}
                      </span>
                    </div>

                    <div className="mt-auto flex w-full flex-col items-center gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          onSelectPlan({
                            planName: plan.tierId,
                            subscriptionStatus: 'trialing',
                            actionKey: trialKey,
                          })
                        }
                        className={`flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-medium whitespace-nowrap transition duration-200 outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-50 ${
                          plan.primaryVariant === 'solid'
                            ? 'bg-[#171717] text-white shadow-xs hover:bg-neutral-800'
                            : 'border border-neutral-200 bg-transparent text-neutral-900 shadow-xs hover:bg-neutral-50'
                        }`}
                      >
                        {busyActionKey === trialKey ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>Setting up...</span>
                          </>
                        ) : (
                          'Start 7-day trial'
                        )}
                      </button>

                      <p className="text-sm font-medium text-neutral-600">
                        or{' '}
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            onSelectPlan({
                              planName: plan.tierId,
                              subscriptionStatus: 'active',
                              actionKey: buyKey,
                            })
                          }
                          className="cursor-pointer underline underline-offset-4 hover:text-[#171717] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {busyActionKey === buyKey ? 'activating...' : 'buy now'}
                        </button>
                      </p>
                    </div>
                  </div>
                </div>

                {/* Feature List Section */}
                <div className="flex flex-col gap-3 border-t border-neutral-200 px-5 py-6">
                  {plan.featuresHeading && (
                    <p className="text-[13px] font-medium leading-[1.5] text-neutral-500">
                      {plan.featuresHeading}
                    </p>
                  )}
                  <ul className="flex flex-col gap-3">
                    {plan.features.map((feat) => (
                      <li key={feat.label}>
                        <span
                          title={feat.hint}
                          className={`flex items-center gap-2 text-[14px] font-medium leading-[1.4] tracking-[-0.02em] text-neutral-600 ${
                            feat.dotted ? 'cursor-help' : ''
                          }`}
                        >
                          <FeatureIcon name={feat.icon} />
                          <span
                            className={
                              feat.dotted
                                ? 'underline decoration-neutral-300 decoration-dotted underline-offset-2'
                                : ''
                            }
                          >
                            {feat.label}
                          </span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            );
          })}

          {/* Enterprise Column */}
          <div className="flex flex-col bg-white lg:row-span-2 lg:grid lg:grid-rows-[subgrid]">
            <div className="flex flex-col gap-3 p-3">
              <div
                aria-hidden="true"
                className="h-1.5 w-full shrink-0"
                style={{ background: '#06b6d4' }}
              />

              <div className="flex flex-1 flex-col gap-5 px-2 pt-3">
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[16px] font-semibold tracking-[-0.02em] text-neutral-900">
                      Enterprise
                    </span>
                  </div>

                  <div className="flex flex-col gap-1">
                    <span className="text-[28px] font-medium leading-[1.3] tracking-[-0.04em] text-[#171717]">
                      Let’s talk
                    </span>
                    <span className="text-[14px] font-medium leading-[1.4] tracking-[-0.02em] text-neutral-500">
                      Power at your pace with custom solutions.
                    </span>
                  </div>
                </div>

                <div className="mt-auto flex flex-col items-center gap-2">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => setEnterpriseOpen(true)}
                    className="flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-neutral-200 bg-transparent px-4 py-2 text-sm font-medium whitespace-nowrap text-neutral-900 shadow-xs transition duration-200 outline-none hover:bg-neutral-50 focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-50"
                  >
                    {busyActionKey === 'Enterprise-contact' ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Setting up...</span>
                      </>
                    ) : (
                      'Contact us'
                    )}
                  </button>
                  <p aria-hidden="true" className="invisible text-sm font-medium">
                    or buy now
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-3 border-t border-neutral-200 px-5 py-6">
              <p className="text-[13px] font-medium leading-[1.5] text-neutral-500">
                Everything in Business, plus
              </p>
              <ul className="flex flex-col gap-3">
                {ENTERPRISE_FEATURES.map((feat) => (
                  <li key={feat.label}>
                    <span
                      title={feat.hint}
                      className={`flex items-center gap-2 text-[14px] font-medium leading-[1.4] tracking-[-0.02em] text-neutral-600 ${
                        feat.dotted ? 'cursor-help' : ''
                      }`}
                    >
                      <FeatureIcon name={feat.icon} />
                      <span
                        className={
                          feat.dotted
                            ? 'underline decoration-neutral-300 decoration-dotted underline-offset-2'
                            : ''
                        }
                      >
                        {feat.label}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Enterprise Contact Modal */}
      {enterpriseOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="enterprise-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/45 p-4 backdrop-blur-[1px]"
          onClick={() => setEnterpriseOpen(false)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleEnterpriseSubmit}
            className="relative w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-6 shadow-xl"
          >
            <button
              type="button"
              onClick={() => setEnterpriseOpen(false)}
              aria-label="Close dialog"
              className="absolute right-4 top-4 cursor-pointer rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
            >
              <X className="h-4 w-4" />
            </button>

            <h2
              id="enterprise-dialog-title"
              className="text-lg font-semibold text-[#171717]"
            >
              Talk to Enterprise sales
            </h2>
            <p className="mt-1 text-sm text-neutral-500">
              Share your organization details and we will activate your workspace and launch your chatbot right away.
            </p>

            <div className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="enterprise-company"
                  className="block text-sm font-medium text-neutral-900"
                >
                  Company name
                </label>
                <input
                  id="enterprise-company"
                  type="text"
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Acme Corp"
                  className="mt-1.5 h-10 w-full rounded-lg border border-neutral-200 bg-white px-3 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="enterprise-notes"
                  className="block text-sm font-medium text-neutral-900"
                >
                  Requirements (optional)
                </label>
                <textarea
                  id="enterprise-notes"
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Estimated monthly volume, SSO/HIPAA needs, or custom SLAs..."
                  className="mt-1.5 w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEnterpriseOpen(false)}
                className="cursor-pointer rounded-lg border border-neutral-200 bg-white px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isBusy}
                className="cursor-pointer rounded-lg bg-[#171717] px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-60"
              >
                Continue with Enterprise
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
