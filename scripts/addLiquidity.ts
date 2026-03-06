const helpers = require("@nomicfoundation/hardhat-network-helpers")
import { ethers } from "hardhat"

const main = async () => {
	//2-pairs - USDC/DAI pool
	const USDCAddress = "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48" //tokenA
	const DAIAddress = "0x6B175474E89094C44Da98b954EedeAC495271d0F" //tokenB
	const UniRouter = "0x7a250d5630B4cF539739dF2C5dAcb4c659F2488D" //Router

	//Impersonator - impersonate whale
	const Whale = "0xf584f8728b874a6a5c7a8d4d387c9aae9172d621" //works for USDC / DAI
	// const Whale = "0xe3D41d19564922C9952f692C5Dd0563030f5f2EF"
	await helpers.impersonateAccount(Whale)
	const impersonatedSigner = await ethers.getSigner(Whale)

	await helpers.setBalance(
		Whale,
		ethers.parseEther("10"), // 10 ETH for gas
	)

	//Contract addresses
	const USDC = await ethers.getContractAt("IERC20", USDCAddress, impersonatedSigner)
	const DAI = await ethers.getContractAt("IERC20", DAIAddress, impersonatedSigner)
	const Router = await ethers.getContractAt("IUniswapV2Router", UniRouter, impersonatedSigner)

	// Approve Router
	const usdcAmount = ethers.parseUnits("1500", 6)
	const daiAmount = ethers.parseUnits("1500", 18)
	const usdcAmountMin = ethers.parseUnits("1200", 6)
	const daiAmountMin = ethers.parseUnits("1200", 18)
	const deadline = Math.floor(Date.now() / 1000) + 60 * 10

	//Router can now spend the following tokens on my behalf
	// USDC.approve(Router, usdcAmount)
	// DAI.approve(Router, daiAmount)
	await USDC.approve(await Router.getAddress(), usdcAmount, {
		maxFeePerGas: ethers.parseUnits("30", "gwei"),
		maxPriorityFeePerGas: ethers.parseUnits("2", "gwei"),
	})

	await DAI.approve(await Router.getAddress(), daiAmount, {
		maxFeePerGas: ethers.parseUnits("30", "gwei"),
		maxPriorityFeePerGas: ethers.parseUnits("2", "gwei"),
	})

	const impersonatedSignerAddress = await impersonatedSigner.getAddress()
	const routerAddress = await Router.getAddress()

	const usdcBalanceBefore = await USDC.balanceOf(impersonatedSignerAddress)
	const daiBalanceBefore = await DAI.balanceOf(impersonatedSignerAddress)
	// await USDC.allowance(impersonatedSignerAddress, routerAddress)
	const usdcAllowanceRouterBefore = await USDC.allowance(impersonatedSignerAddress, routerAddress)
	const daiAllowanceRouterBefore = await DAI.allowance(impersonatedSignerAddress, routerAddress)

	console.log(`========================Before======================`)
	console.log(`usdcBalanceBefore ${usdcBalanceBefore}`)
	console.log(`daiBalanceBefore ${daiBalanceBefore}`)
	console.log(`usdcAllowanceRouterBefore ${usdcAllowanceRouterBefore}`)
	console.log(`daiAllowanceRouterBefore ${daiAllowanceRouterBefore}`)
	console.log(`========================Before======================`)

	// console.log(await USDC.balanceOf(Whale))
	// console.log(await DAI.balanceOf(Whale))

	//Pair contract address
	//Uniswap Function
	const txn = await Router.addLiquidity(
		USDCAddress,
		DAIAddress,
		usdcAmount,
		daiAmount,
		usdcAmountMin,
		daiAmountMin,
		impersonatedSignerAddress,
		deadline,
	)
	//Result
	await txn.wait()

	const usdcBalanceAfter = await USDC.balanceOf(impersonatedSignerAddress)
	const daiBalanceAfter = await DAI.balanceOf(impersonatedSignerAddress)
	const usdcAllowanceRouterAfter = await USDC.allowance(impersonatedSignerAddress, routerAddress)
	const daiAllowanceRouterAfter = await DAI.allowance(impersonatedSignerAddress, routerAddress)

	console.log(`========================After======================`)
	console.log(`usdcBalanceAfter ${usdcBalanceAfter}`)
	console.log(`daiBalanceAfter ${daiBalanceAfter}`)
	console.log(`usdcAllowanceRouterAfter ${usdcAllowanceRouterAfter}`)
	console.log(`daiAllowanceRouterAfter ${daiAllowanceRouterAfter}`)
	console.log(`========================After======================`)

	console.log(`========================Balance======================`)
	const usdcUsed = usdcBalanceBefore - usdcBalanceAfter
	const daiUsed = daiBalanceBefore - daiBalanceAfter

	console.log("USDC USED:", ethers.formatUnits(usdcUsed, 6))
	console.log("DAI USED:", ethers.formatUnits(daiUsed, 18))
	console.log(`========================Balance======================`)
}

main().catch((error) => {
	console.error(error)
	process.exitCode = 1
})
