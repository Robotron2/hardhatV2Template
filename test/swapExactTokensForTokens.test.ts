import { expect } from "chai"
import { ethers, network } from "hardhat"
import { Signer, parseUnits, formatUnits } from "ethers"
import { ensureApproval } from "../utils/ensureApproval"
import { ensurePairAndBootstrap } from "../utils/ensurePairAndBootstrap"

describe("Uniswap V2 Swap Test mainnet fork", function () {
	let signer: any
	let ownerAddress: string
	let tokenA: any
	let tokenB: any
	let router: any
	let factory: any

	const SHIB_ADDRESS = "0x95aD61b0a150d79219dCF64E1E6Cc01f0B64C4cE"
	const THRESH_ADDRESS = "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48"
	const ROUTER_ADDRESS = "0x7a250d5630B4cF539739dF2C5dAcb4c659F2488D"
	const WHALE_ADDRESS = "0x02E2201576FBbeFb52812f2eE7F08eB4774B481e"

	const AMOUNT_IN = parseUnits("100", 18)
	const BOOTSTRAP_A = parseUnits("1000", 18)
	const BOOTSTRAP_B = parseUnits("1000", 18)

	before(async function () {
		// 1. Impersonate the whale
		await network.provider.request({
			method: "hardhat_impersonateAccount",
			params: [WHALE_ADDRESS],
		})

		// 2. Fund the whale with ETH for gas fees
		await network.provider.send("hardhat_setBalance", [
			WHALE_ADDRESS,
			"0x56BC75E2D63100000", // 100 ETH
		])

		signer = await ethers.getSigner(WHALE_ADDRESS)
		ownerAddress = await signer.getAddress()

		// 3. Initialize contract instances
		tokenA = await ethers.getContractAt("IERC20", SHIB_ADDRESS, signer)
		tokenB = await ethers.getContractAt("IERC20", THRESH_ADDRESS, signer)
		router = await ethers.getContractAt("IUniswapV2Router", ROUTER_ADDRESS, signer)

		const factoryAddr = await router.factory()
		factory = await ethers.getContractAt("IUniswapV2Factory", factoryAddr, signer)
	})

	it("Should ensure pair exists and has liquidity via bootstrap utility", async function () {
		await ensurePairAndBootstrap(router, factory, tokenA, tokenB, BOOTSTRAP_A, BOOTSTRAP_B, signer)

		const pairAddress = await factory.getPair(SHIB_ADDRESS, THRESH_ADDRESS)
		const pair = await ethers.getContractAt("IUniswapV2Pair", pairAddress)
		const [reserve0, reserve1] = await pair.getReserves()

		expect(pairAddress).to.not.equal(ethers.ZeroAddress)
		expect(reserve0).to.be.gt(0n)
		expect(reserve1).to.be.gt(0n)
	})

	it("Should handle approvals correctly", async function () {
		await ensureApproval(tokenA, ownerAddress, ROUTER_ADDRESS, AMOUNT_IN, signer)
		const allowance = await tokenA.allowance(ownerAddress, ROUTER_ADDRESS)

		expect(allowance).to.be.at.least(AMOUNT_IN)
	})

	it("Should execute the swap successfully", async function () {
		const balanceBefore = await tokenB.balanceOf(ownerAddress)

		const path = [SHIB_ADDRESS, THRESH_ADDRESS]
		const amounts = await router.getAmountsOut(AMOUNT_IN, path)
		const amountOutMin = (amounts[1] * 99n) / 100n
		const deadline = Math.floor(Date.now() / 1000) + 600

		const tx = await router.swapExactTokensForTokens(AMOUNT_IN, amountOutMin, path, ownerAddress, deadline)
		await tx.wait()

		const balanceAfter = await tokenB.balanceOf(ownerAddress)

		console.log(`Swap Result: Received ${formatUnits(balanceAfter - balanceBefore, 18)} THRESH`)
		expect(balanceAfter).to.be.gt(balanceBefore)
	})
})
