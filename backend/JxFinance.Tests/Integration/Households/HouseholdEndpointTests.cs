namespace JxFinance.Tests.Integration.Households;

[Collection<PeopleCollection>]
public sealed class HouseholdEndpointTests(PeopleFixture fixture) : IntegrationTestBase(fixture)
{
    [Fact]
    public async Task Create_household_makes_the_creator_its_owner()
    {
        var household = await PostAsync<HouseholdDto>(Client, "/api/households", new { name = $"Household {Guid.NewGuid():N}" });

        Assert.Equal("owner", household.MyRole);
        Assert.Equal("owner", Assert.Single(household.Members).Role);

        var households = await Client.GetFromJsonAsync<List<HouseholdDto>>("/api/households", TestContext.Current.CancellationToken);
        Assert.Contains(households!, h => h.Id == household.Id);
    }

    [Fact]
    public async Task Owner_can_invite_back_a_member_they_removed()
    {
        var user = await CreateUserAsync();
        var household = await CreateHouseholdAsync(user);
        using var userClient = await LoginAsync(user);
        (await Client.DeleteAsync($"/api/households/{household}/members/{user.Id}", TestContext.Current.CancellationToken)).EnsureSuccessStatusCode();

        await Seed.JoinHouseholdAsync(Client, household, user, userClient, "owner");

        var updated = await Client.GetFromJsonAsync<HouseholdDto>($"/api/households/{household}", TestContext.Current.CancellationToken);
        Assert.Contains(updated!.Members, m => m.Email == user.Email && m.Role == "owner");
    }

    [Fact]
    public async Task A_member_can_view_but_not_rename_invite_members_or_delete_the_household()
    {
        var member = await CreateUserAsync();
        var other = await CreateUserAsync();
        var household = await CreateHouseholdAsync(member);
        using var memberClient = await LoginAsync(member);

        var renameResponse = await memberClient.PutAsJsonAsync(
            $"/api/households/{household}",
            new { id = household, name = "Renamed by member" }, TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.Forbidden, renameResponse.StatusCode);

        var addResponse = await memberClient.PostAsJsonAsync(
            $"/api/households/{household}/invitations",
            new { email = other.Email, role = "member" }, TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.Forbidden, addResponse.StatusCode);

        var deleteResponse = await memberClient.DeleteAsync($"/api/households/{household}", TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.Forbidden, deleteResponse.StatusCode);

        var getResponse = await memberClient.GetAsync($"/api/households/{household}", TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.OK, getResponse.StatusCode);
    }

    [Fact]
    public async Task Inviting_without_an_email_or_with_an_undefined_role_is_a_validation_error()
    {
        var household = await CreateHouseholdAsync();
        var user = await CreateUserAsync();

        var missingEmail = await Client.PostAsJsonAsync($"/api/households/{household}/invitations", new { role = "member" }, TestContext.Current.CancellationToken);
        await AssertValidationErrorAsync(missingEmail, "email");

        var malformedEmail = await Client.PostAsJsonAsync($"/api/households/{household}/invitations", new { email = "not-an-email", role = "member" }, TestContext.Current.CancellationToken);
        await AssertValidationErrorAsync(malformedEmail, "email");

        var undefinedRole = await Client.PostAsJsonAsync($"/api/households/{household}/invitations", new { email = user.Email, role = 7 }, TestContext.Current.CancellationToken);
        await AssertValidationErrorAsync(undefinedRole, "role");

        var missingRole = await Client.PostAsJsonAsync($"/api/households/{household}/invitations", new { email = user.Email }, TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.BadRequest, missingRole.StatusCode);

        var unchanged = await Client.GetFromJsonAsync<HouseholdDto>($"/api/households/{household}", TestContext.Current.CancellationToken);
        Assert.Single(unchanged!.Members);
        Assert.Empty(unchanged.Invitations);
    }

    [Fact]
    public async Task Changing_a_member_to_an_undefined_role_is_a_validation_error()
    {
        var member = await CreateUserAsync();
        var household = await CreateHouseholdAsync(member);

        var undefinedRole = await Client.PutAsJsonAsync($"/api/households/{household}/members/{member.Id}", new { role = 7 }, TestContext.Current.CancellationToken);
        await AssertValidationErrorAsync(undefinedRole, "role");

        var missingRole = await Client.PutAsJsonAsync($"/api/households/{household}/members/{member.Id}", new { }, TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.BadRequest, missingRole.StatusCode);

        var unchanged = await Client.GetFromJsonAsync<HouseholdDto>($"/api/households/{household}", TestContext.Current.CancellationToken);
        Assert.Contains(unchanged!.Members, m => m.UserId == member.Id && m.Role == "member");
    }

    [Fact]
    public async Task Cannot_remove_the_last_owner()
    {
        var household = await CreateHouseholdAsync();
        var me = await Client.GetFromJsonAsync<IdDto>("/api/auth/me", TestContext.Current.CancellationToken);

        var response = await Client.DeleteAsync($"/api/households/{household}/members/{me!.Id}", TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    private sealed record HouseholdMemberDto(Guid UserId, string Email, string DisplayName, string Role);

    private sealed record HouseholdDto(Guid Id, string Name, string MyRole, List<HouseholdMemberDto> Members, List<IdDto> Invitations);
}
