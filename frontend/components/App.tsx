"use client";
import { useEffect, useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { parseEther, formatEther } from "viem";
import { ConnectButton } from "./ConnectButton";
const ADDR=(process.env.NEXT_PUBLIC_CONTRACT_ADDRESS||"0x0") as `0x${string}`;
const ABI=[
  {name:"stake",type:"function",stateMutability:"payable",inputs:[],outputs:[]},
  {name:"unstake",type:"function",stateMutability:"nonpayable",inputs:[{name:"amount",type:"uint256"}],outputs:[]},
  {name:"claimReward",type:"function",stateMutability:"nonpayable",inputs:[],outputs:[]},
  {name:"depositRewards",type:"function",stateMutability:"payable",inputs:[],outputs:[]},
  {name:"pendingReward",type:"function",stateMutability:"view",inputs:[{name:"user",type:"address"}],outputs:[{type:"uint256"}]},
  {name:"getStake",type:"function",stateMutability:"view",inputs:[{name:"user",type:"address"}],outputs:[{type:"tuple",components:[{name:"amount",type:"uint256"},{name:"stakedAt",type:"uint256"},{name:"lastClaimed",type:"uint256"},{name:"totalClaimed",type:"uint256"}]}]},
  {name:"totalStaked",type:"function",stateMutability:"view",inputs:[],outputs:[{type:"uint256"}]},
  {name:"rewardRate",type:"function",stateMutability:"view",inputs:[],outputs:[{type:"uint256"}]},
  {name:"stakerCount",type:"function",stateMutability:"view",inputs:[],outputs:[{type:"uint256"}]},
  {name:"rewardPool",type:"function",stateMutability:"view",inputs:[],outputs:[{type:"uint256"}]},
  {name:"owner",type:"function",stateMutability:"view",inputs:[],outputs:[{type:"address"}]},
] as const;
export default function App(){
  const {address,isConnected}=useAccount();
  const [stakeAmt,setStakeAmt]=useState("10");
  const [unstakeAmt,setUnstakeAmt]=useState("");
  const [depositAmt,setDepositAmt]=useState("50");
  const {data:totalStaked,refetch:rTotal}=useReadContract({address:ADDR,abi:ABI,functionName:"totalStaked"});
  const {data:rewardRate}=useReadContract({address:ADDR,abi:ABI,functionName:"rewardRate"});
  const {data:stakerCount}=useReadContract({address:ADDR,abi:ABI,functionName:"stakerCount"});
  const {data:rewardPool,refetch:rPool}=useReadContract({address:ADDR,abi:ABI,functionName:"rewardPool"});
  const {data:myStake,refetch:rStake}=useReadContract({address:ADDR,abi:ABI,functionName:"getStake",args:address?[address]:undefined,query:{enabled:!!address}});
  const {data:pending,refetch:rPending}=useReadContract({address:ADDR,abi:ABI,functionName:"pendingReward",args:address?[address]:undefined,query:{enabled:!!address}});
  const {data:contractOwner}=useReadContract({address:ADDR,abi:ABI,functionName:"owner"});
  const {writeContract,data:txHash,isPending,reset}=useWriteContract();
  const {isSuccess,isLoading:isConfirming}=useWaitForTransactionReceipt({hash:txHash,query:{enabled:!!txHash}});
  useEffect(()=>{if(!isSuccess)return;rTotal();rStake();rPending();rPool();reset();},[isSuccess]);// eslint-disable-line
  const busy=isPending||isConfirming;
  const apy=rewardRate?Number(rewardRate)*365/100:0;
  const isOwner=address?.toLowerCase()===contractOwner?.toLowerCase();
  return(
    <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col">
      <header className="border-b border-gray-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3"><span className="text-2xl">⚡</span><span className="font-bold text-lg">Arc Staking</span><span className="text-xs bg-green-500/20 text-green-400 border border-green-500/30 px-2 py-0.5 rounded-full">{stakerCount?.toString()??"0"} stakers</span></div>
        <ConnectButton/>
      </header>
      <main className="flex-1 max-w-xl mx-auto w-full px-4 py-8 space-y-6">
        <div className="text-center"><h1 className="text-4xl font-extrabold bg-gradient-to-br from-green-400 to-emerald-500 bg-clip-text text-transparent">Stake & Earn ⚡</h1><p className="text-gray-400 text-sm mt-1">Stake USDC and earn daily rewards on Arc</p></div>
        {busy&&<div className="text-center text-sm text-green-400 bg-green-500/10 border border-green-500/20 rounded-xl py-3 animate-pulse">{isPending?"Confirm in wallet...":"Processing..."}</div>}
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-gray-900 border border-green-500/20 rounded-2xl p-4 text-center"><div className="text-xs text-gray-500 mb-1">APY</div><div className="text-2xl font-black text-green-400">{apy}%</div></div>
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4 text-center"><div className="text-xs text-gray-500 mb-1">Total Staked</div><div className="text-lg font-black">{totalStaked?formatEther(totalStaked):"0"}</div><div className="text-xs text-gray-600">USDC</div></div>
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4 text-center"><div className="text-xs text-gray-500 mb-1">Reward Pool</div><div className="text-lg font-black">{rewardPool?formatEther(rewardPool):"0"}</div><div className="text-xs text-gray-600">USDC</div></div>
        </div>
        {isConnected&&myStake&&myStake.amount>0n&&<div className="bg-gray-900 border border-green-500/30 rounded-2xl p-6 space-y-4 shadow-[0_0_30px_rgba(34,197,94,0.08)]">
          <div className="grid grid-cols-2 gap-3 text-center">
            <div><div className="text-xs text-gray-500">Staked</div><div className="text-2xl font-black text-green-400">{formatEther(myStake.amount)}</div><div className="text-xs text-gray-600">USDC</div></div>
            <div><div className="text-xs text-gray-500">Pending Reward</div><div className="text-2xl font-black text-yellow-400">{pending?Number(formatEther(pending)).toFixed(6):"0.000000"}</div><div className="text-xs text-gray-600">USDC</div></div>
          </div>
          <div className="flex gap-2">
            <button onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"claimReward"})} disabled={busy||!pending||pending===0n} className="flex-1 py-2.5 bg-yellow-500 text-black font-bold rounded-xl hover:bg-yellow-400 disabled:opacity-40">{busy?"...":"Claim Rewards"}</button>
            <div className="flex gap-1 flex-1"><input value={unstakeAmt} onChange={e=>setUnstakeAmt(e.target.value)} type="number" placeholder="Amount" className="flex-1 bg-gray-800 border border-gray-700 rounded-xl px-3 py-2 text-sm focus:outline-none"/><button onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"unstake",args:[parseEther(unstakeAmt||"0")]})} disabled={busy||!unstakeAmt} className="px-3 py-2 bg-gray-700 text-white font-semibold rounded-xl hover:bg-gray-600 disabled:opacity-40 text-sm">{busy?"...":"Unstake"}</button></div>
          </div>
          <div className="text-xs text-gray-500 text-center">Total claimed: {formatEther(myStake.totalClaimed)} USDC</div>
        </div>}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4">
          <h3 className="font-semibold text-sm text-gray-300">Stake USDC</h3>
          <div className="flex gap-2">{["5","10","50","100"].map(v=><button key={v} onClick={()=>setStakeAmt(v)} className={`flex-1 py-2 rounded-lg text-sm font-semibold border transition-all ${stakeAmt===v?"bg-green-500 border-green-500 text-black":"bg-gray-800 border-gray-700 text-gray-400 hover:border-green-500"}`}>{v}</button>)}</div>
          <input value={stakeAmt} onChange={e=>setStakeAmt(e.target.value)} type="number" className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-green-500"/>
          <button onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"stake",value:parseEther(stakeAmt||"0")})} disabled={!isConnected||busy||!stakeAmt} className="w-full py-3 font-bold rounded-xl bg-gradient-to-r from-green-500 to-emerald-500 text-black hover:opacity-90 disabled:opacity-40">{!isConnected?"Connect Wallet":busy?"Staking...":"⚡ Stake "+stakeAmt+" USDC"}</button>
        </div>
        {isOwner&&<div className="bg-gray-900 border border-gray-800 rounded-2xl p-4 space-y-3"><h3 className="text-xs text-gray-500 uppercase tracking-wider">Owner: Add Rewards</h3><div className="flex gap-2"><input value={depositAmt} onChange={e=>setDepositAmt(e.target.value)} type="number" className="flex-1 bg-gray-800 border border-gray-700 rounded-xl px-3 py-2 text-sm focus:outline-none"/><button onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"depositRewards",value:parseEther(depositAmt||"0")})} disabled={busy} className="px-4 py-2 bg-gray-700 text-white font-semibold rounded-xl hover:bg-gray-600 text-sm">{busy?"...":"Deposit"}</button></div></div>}
      </main>
      <footer className="border-t border-gray-800 py-4 text-center text-gray-600 text-xs">Built on <a href="https://arc.network" target="_blank" rel="noopener noreferrer" className="text-green-400 hover:underline">Arc Network</a></footer>
    </div>
  );
}
