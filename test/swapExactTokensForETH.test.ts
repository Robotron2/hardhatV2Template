import { expect } from "chai"
import { ethers, network } from "hardhat"
import { parseUnits, formatEther } from "ethers"

import { ensureApproval } from "../utils/ensureApproval"
import { ensurePairAndBootstrap } from "../utils/ensurePairAndBootstrap"

describe("swapExactTokensForETH mainnet fork", function () {
	let signer: any
	let owner: string
	let token: any
	let weth: any
	let router: any
	let factory: any

	const SHIB = "0x95aD61b0a150d79219dCF64E1E6Cc01f0B64C4cE"
	const WETH = "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2"

	const ROUTER = "0x7a250d5630B4cF539739dF2C5dAcb4c659F2488D"
	const WHALE = "0x02E2201576FBbeFb52812f2eE7F08eB4774B481e"

	const AMOUNT_IN = parseUnits("1000000", 18)

	const BOOTSTRAP_A = parseUnits("10000000", 18)
	const BOOTSTRAP_B = parseUnits("10", 18)

	before(async () => {
		await network.provider.request({
			method: "hardhat_impersonateAccount",
			params: [WHALE],
		})

		await network.provider.send("hardhat_setBalance", [WHALE, "0x56BC75E2D63100000"])

		signer = await ethers.getSigner(WHALE)
		owner = await signer.getAddress()

		token = await ethers.getContractAt("IERC20", SHIB, signer)
		weth = await ethers.getContractAt("IERC20", WETH, signer)

		router = await ethers.getContractAt("IUniswapV2Router", ROUTER, signer)

		const factoryAddr = await router.factory()
		factory = await ethers.getContractAt("IUniswapV2Factory", factoryAddr, signer)
	})

	it("should swap tokens for ETH", async () => {
		await ensurePairAndBootstrap(router, factory, token, weth, BOOTSTRAP_A, BOOTSTRAP_B, signer)

		await ensureApproval(token, owner, ROUTER, AMOUNT_IN, signer)

		const path = [SHIB, WETH]

		const amounts = await router.getAmountsOut(AMOUNT_IN, path)

		const amountOutMin = (amounts[1] * 99n) / 100n

		const ethBefore = await ethers.provider.getBalance(owner)

		const deadline = Math.floor(Date.now() / 1000) + 600

		const tx = await router.swapExactTokensForETH(AMOUNT_IN, amountOutMin, path, owner, deadline)

		await tx.wait()

		const ethAfter = await ethers.provider.getBalance(owner)

		console.log("ETH received:", formatEther(ethAfter - ethBefore))

		expect(ethAfter).to.be.gt(ethBefore)
	})
})
