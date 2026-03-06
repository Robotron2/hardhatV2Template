import { expect } from "chai"
import { ethers, network } from "hardhat"
import { parseUnits, formatUnits } from "ethers"
import { ensureApproval } from "../utils/ensureApproval"
import { ensurePairAndBootstrap } from "../utils/ensurePairAndBootstrap"

describe("swapTokensForExactTokens mainnet fork", function () {
	let signer: any
	let owner: string
	let tokenIn: any
	let tokenOut: any
	let router: any
	let factory: any

	const SHIB = "0x95aD61b0a150d79219dCF64E1E6Cc01f0B64C4cE"
	const USDC = "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48"
	const ROUTER = "0x7a250d5630B4cF539739dF2C5dAcb4c659F2488D"
	const WHALE = "0x02E2201576FBbeFb52812f2eE7F08eB4774B481e"

	const BOOTSTRAP_A = parseUnits("1000", 18)
	const BOOTSTRAP_B = parseUnits("1000", 6)

	const AMOUNT_OUT = parseUnits("10", 6)

	before(async () => {
		await network.provider.request({
			method: "hardhat_impersonateAccount",
			params: [WHALE],
		})

		await network.provider.send("hardhat_setBalance", [WHALE, "0x56BC75E2D63100000"])

		signer = await ethers.getSigner(WHALE)
		owner = await signer.getAddress()

		tokenIn = await ethers.getContractAt("IERC20", SHIB, signer)
		tokenOut = await ethers.getContractAt("IERC20", USDC, signer)

		router = await ethers.getContractAt("IUniswapV2Router", ROUTER, signer)

		const factoryAddr = await router.factory()
		factory = await ethers.getContractAt("IUniswapV2Factory", factoryAddr, signer)
	})

	it("should swap tokens for exact tokens", async () => {
		await ensurePairAndBootstrap(router, factory, tokenIn, tokenOut, BOOTSTRAP_A, BOOTSTRAP_B, signer)

		const path = [SHIB, USDC]

		const amounts = await router.getAmountsIn(AMOUNT_OUT, path)

		const amountInMax = (amounts[0] * 101n) / 100n

		await ensureApproval(tokenIn, owner, ROUTER, amountInMax, signer)

		const balanceBefore = await tokenOut.balanceOf(owner)

		const deadline = Math.floor(Date.now() / 1000) + 600

		const tx = await router.swapTokensForExactTokens(AMOUNT_OUT, amountInMax, path, owner, deadline)

		await tx.wait()

		const balanceAfter = await tokenOut.balanceOf(owner)

		console.log("Received:", formatUnits(balanceAfter - balanceBefore, 6), "USDC")

		expect(balanceAfter).to.be.gt(balanceBefore)
	})
})
