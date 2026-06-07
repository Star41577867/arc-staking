// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract ArcStaking {
    address public owner;
    uint256 public rewardRate; // basis points per day (100 = 1%/day)
    uint256 public totalStaked;
    struct Stake { uint256 amount; uint256 stakedAt; uint256 lastClaimed; uint256 totalClaimed; }
    mapping(address => Stake) public stakes;
    address[] public stakers;
    mapping(address => bool) public isStaker;
    event Staked(address indexed user, uint256 amount);
    event Unstaked(address indexed user, uint256 amount);
    event RewardClaimed(address indexed user, uint256 reward);

    constructor(uint256 _rewardRate) { owner = msg.sender; rewardRate = _rewardRate; }
    receive() external payable {}

    function stake() external payable {
        require(msg.value > 0, "Amount required");
        Stake storage s = stakes[msg.sender];
        if (s.amount > 0) _claimInternal(msg.sender);
        s.amount += msg.value;
        if (s.stakedAt == 0) s.stakedAt = block.timestamp;
        s.lastClaimed = block.timestamp;
        totalStaked += msg.value;
        if (!isStaker[msg.sender]) { isStaker[msg.sender] = true; stakers.push(msg.sender); }
        emit Staked(msg.sender, msg.value);
    }
    function unstake(uint256 amount) external {
        Stake storage s = stakes[msg.sender];
        require(s.amount >= amount, "Insufficient");
        _claimInternal(msg.sender);
        s.amount -= amount;
        totalStaked -= amount;
        (bool ok,) = payable(msg.sender).call{value: amount}("");
        require(ok, "Transfer failed");
        emit Unstaked(msg.sender, amount);
    }
    function claimReward() external { _claimInternal(msg.sender); }
    function _claimInternal(address user) internal {
        uint256 reward = pendingReward(user);
        if (reward == 0) return;
        stakes[user].lastClaimed = block.timestamp;
        stakes[user].totalClaimed += reward;
        (bool ok,) = payable(user).call{value: reward}("");
        require(ok, "Transfer failed");
        emit RewardClaimed(user, reward);
    }
    function pendingReward(address user) public view returns (uint256) {
        Stake memory s = stakes[user];
        if (s.amount == 0) return 0;
        uint256 elapsed = block.timestamp - s.lastClaimed;
        return s.amount * rewardRate * elapsed / (10000 * 1 days);
    }
    function depositRewards() external payable { require(msg.sender == owner, "Not owner"); }
    function setRewardRate(uint256 rate) external { require(msg.sender == owner, "Not owner"); rewardRate = rate; }
    function getStake(address user) external view returns (Stake memory) { return stakes[user]; }
    function stakerCount() external view returns (uint256) { return stakers.length; }
    function rewardPool() external view returns (uint256) { return address(this).balance > totalStaked ? address(this).balance - totalStaked : 0; }
}
