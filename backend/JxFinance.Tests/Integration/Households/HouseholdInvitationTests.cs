namespace JxFinance.Tests.Integration.Households;

[Collection<PeopleCollection>]
public sealed class HouseholdInvitationTests(PeopleFixture fixture) : IntegrationTestBase(fixture)
{
    [Fact]
    public async Task An_invited_user_sees_nothing_of_the_household_until_they_accept()
    {
        var household = await Seed.HouseholdAsync(Client, "Seaside flat");
        var account = await CreateAccountAsync("10.00", householdId: household);
        var user = await CreateUserAsync();
        using var userClient = await LoginAsync(user);

        var invited = await PostAsync<HouseholdDto>(Client, InvitationsUrl(household), new { email = $"  {user.Email.ToUpperInvariant()} ", role = "member" });

        Assert.Single(invited.Members);
        var pending = Assert.Single(invited.Invitations);
        Assert.Equal(user.Email.ToUpperInvariant(), pending.Email);
        Assert.Equal("member", pending.Role);
        Assert.Empty((await userClient.GetFromJsonAsync<List<HouseholdDto>>("/api/households", TestContext.Current.CancellationToken))!);
        Assert.Equal(HttpStatusCode.NotFound, (await userClient.GetAsync($"/api/households/{household}", TestContext.Current.CancellationToken)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await userClient.GetAsync($"/api/accounts/{account}", TestContext.Current.CancellationToken)).StatusCode);

        var received = Assert.Single(await ReceivedAsync(userClient));
        Assert.Equal(household, received.HouseholdId);
        Assert.Equal("Seaside flat", received.HouseholdName);
        Assert.False(string.IsNullOrEmpty(received.InvitedBy));
        Assert.Equal("member", received.Role);

        var joined = await PostAsync<HouseholdDto>(userClient, $"/api/households/invitations/{received.Id}/accept", new { });

        Assert.Equal("member", joined.MyRole);
        Assert.Contains(joined.Members, m => m.UserId == user.Id && m.Role == "member");
        Assert.Empty(joined.Invitations);
        Assert.Empty(await ReceivedAsync(userClient));
        Assert.Equal(HttpStatusCode.OK, (await userClient.GetAsync($"/api/accounts/{account}", TestContext.Current.CancellationToken)).StatusCode);
        var owners = await Client.GetFromJsonAsync<HouseholdDto>($"/api/households/{household}", TestContext.Current.CancellationToken);
        Assert.Empty(owners!.Invitations);
        var audit = await Client.GetFromJsonAsync<AuditPageDto>($"/api/households/{household}/audit", TestContext.Current.CancellationToken);
        var added = Assert.Single(audit!.Items, e => e.Action == "memberAdded");
        Assert.Equal(user.Id, added.ActorUserId);
        Assert.Equal(user.Id, added.EntityId);
    }

    [Fact]
    public async Task An_invitation_as_owner_makes_the_person_an_owner_on_accepting()
    {
        var household = await Seed.HouseholdAsync(Client);
        var user = await CreateUserAsync();
        using var userClient = await LoginAsync(user);
        await PostAsync<HouseholdDto>(Client, InvitationsUrl(household), new { email = user.Email, role = "owner" });

        var received = Assert.Single(await ReceivedAsync(userClient));
        var joined = await PostAsync<HouseholdDto>(userClient, $"/api/households/invitations/{received.Id}/accept", new { });

        Assert.Equal("owner", joined.MyRole);
    }

    [Fact]
    public async Task Declining_drops_the_invitation_without_joining_and_the_owner_can_invite_again()
    {
        var household = await Seed.HouseholdAsync(Client);
        var user = await CreateUserAsync();
        using var userClient = await LoginAsync(user);
        await PostAsync<HouseholdDto>(Client, InvitationsUrl(household), new { email = user.Email, role = "member" });
        var received = Assert.Single(await ReceivedAsync(userClient));

        var declined = await userClient.PostAsync($"/api/households/invitations/{received.Id}/decline", null, TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.NoContent, declined.StatusCode);
        Assert.Empty(await ReceivedAsync(userClient));
        Assert.Empty((await userClient.GetFromJsonAsync<List<HouseholdDto>>("/api/households", TestContext.Current.CancellationToken))!);
        Assert.Empty((await Client.GetFromJsonAsync<HouseholdDto>($"/api/households/{household}", TestContext.Current.CancellationToken))!.Invitations);
        var again = await PostAsync<HouseholdDto>(Client, InvitationsUrl(household), new { email = user.Email, role = "member" });
        Assert.Single(again.Invitations);
    }

    [Fact]
    public async Task A_withdrawn_invitation_can_no_longer_be_accepted()
    {
        var household = await Seed.HouseholdAsync(Client);
        var user = await CreateUserAsync();
        using var userClient = await LoginAsync(user);
        var invited = await PostAsync<HouseholdDto>(Client, InvitationsUrl(household), new { email = user.Email, role = "member" });
        var received = Assert.Single(await ReceivedAsync(userClient));

        var withdrawn = await Client.DeleteAsync($"{InvitationsUrl(household)}/{invited.Invitations[0].Id}", TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.OK, withdrawn.StatusCode);
        Assert.Empty((await withdrawn.Content.ReadFromJsonAsync<HouseholdDto>(TestContext.Current.CancellationToken))!.Invitations);
        Assert.Empty(await ReceivedAsync(userClient));
        await AssertProblemAsync(
            await userClient.PostAsync($"/api/households/invitations/{received.Id}/accept", null, TestContext.Current.CancellationToken),
            HttpStatusCode.NotFound,
            "resource.notFound");
    }

    [Fact]
    public async Task Only_the_invited_address_can_answer_an_invitation()
    {
        var household = await Seed.HouseholdAsync(Client);
        var user = await CreateUserAsync();
        using var userClient = await LoginAsync(user);
        using var otherClient = await CreateUserClientAsync();
        await PostAsync<HouseholdDto>(Client, InvitationsUrl(household), new { email = user.Email, role = "member" });
        var received = Assert.Single(await ReceivedAsync(userClient));

        Assert.Empty(await ReceivedAsync(otherClient));
        Assert.Empty(await ReceivedAsync(Client));
        foreach (var client in new[] { otherClient, Client })
        {
            await AssertProblemAsync(
                await client.PostAsync($"/api/households/invitations/{received.Id}/accept", null, TestContext.Current.CancellationToken),
                HttpStatusCode.NotFound,
                "resource.notFound");
            await AssertProblemAsync(
                await client.PostAsync($"/api/households/invitations/{received.Id}/decline", null, TestContext.Current.CancellationToken),
                HttpStatusCode.NotFound,
                "resource.notFound");
        }

        Assert.Single(await ReceivedAsync(userClient));
    }

    [Fact]
    public async Task Inviting_an_address_without_an_account_answers_like_any_other_invitation()
    {
        var household = await Seed.HouseholdAsync(Client);

        var invited = await PostAsync<HouseholdDto>(Client, InvitationsUrl(household), new { email = $"nobody-{Guid.NewGuid():N}@localhost", role = "member" });

        Assert.Single(invited.Members);
        Assert.Single(invited.Invitations);
    }

    [Fact]
    public async Task Inviting_a_member_or_an_invited_address_again_conflicts()
    {
        var member = await CreateUserAsync();
        var household = await CreateHouseholdAsync(member);
        var email = $"invitee-{Guid.NewGuid():N}@localhost";
        await PostAsync<HouseholdDto>(Client, InvitationsUrl(household), new { email, role = "member" });

        await AssertProblemAsync(
            await Client.PostAsJsonAsync(InvitationsUrl(household), new { email = member.Email, role = "member" }, TestContext.Current.CancellationToken),
            HttpStatusCode.Conflict,
            "conflict.duplicate");
        await AssertProblemAsync(
            await Client.PostAsJsonAsync(InvitationsUrl(household), new { email = email.ToUpperInvariant(), role = "owner" }, TestContext.Current.CancellationToken),
            HttpStatusCode.Conflict,
            "conflict.duplicate");
    }

    [Fact]
    public async Task A_member_neither_sees_nor_withdraws_pending_invitations()
    {
        var member = await CreateUserAsync();
        var household = await CreateHouseholdAsync(member);
        using var memberClient = await LoginAsync(member);
        var invited = await PostAsync<HouseholdDto>(Client, InvitationsUrl(household), new { email = $"invitee-{Guid.NewGuid():N}@localhost", role = "member" });

        var seen = await memberClient.GetFromJsonAsync<HouseholdDto>($"/api/households/{household}", TestContext.Current.CancellationToken);
        Assert.Empty(seen!.Invitations);
        await AssertProblemAsync(
            await memberClient.DeleteAsync($"{InvitationsUrl(household)}/{invited.Invitations[0].Id}", TestContext.Current.CancellationToken),
            HttpStatusCode.Forbidden,
            "access.forbidden");
        await AssertProblemAsync(
            await memberClient.PostAsJsonAsync(InvitationsUrl(household), new { email = $"x-{Guid.NewGuid():N}@localhost", role = "member" }, TestContext.Current.CancellationToken),
            HttpStatusCode.Forbidden,
            "access.forbidden");
    }

    [Fact]
    public async Task An_invitation_to_a_deleted_household_is_hidden_until_it_is_restored()
    {
        var household = await Seed.HouseholdAsync(Client);
        var user = await CreateUserAsync();
        using var userClient = await LoginAsync(user);
        await PostAsync<HouseholdDto>(Client, InvitationsUrl(household), new { email = user.Email, role = "member" });
        var received = Assert.Single(await ReceivedAsync(userClient));

        (await Client.DeleteAsync($"/api/households/{household}", TestContext.Current.CancellationToken)).EnsureSuccessStatusCode();

        Assert.Empty(await ReceivedAsync(userClient));
        await AssertProblemAsync(
            await userClient.PostAsync($"/api/households/invitations/{received.Id}/accept", null, TestContext.Current.CancellationToken),
            HttpStatusCode.NotFound,
            "resource.notFound");
    }

    [Fact]
    public async Task A_member_who_leaves_takes_their_shared_records_back_and_stops_seeing_the_household()
    {
        var pair = await CreateHouseholdPairAsync();
        var theirs = await CreateAccountAsync("20.00", householdId: pair.HouseholdId, client: pair.PartnerClient);
        var ours = await CreateAccountAsync("30.00", householdId: pair.HouseholdId);

        var left = await pair.PartnerClient.PostAsync($"/api/households/{pair.HouseholdId}/leave", null, TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.NoContent, left.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await pair.PartnerClient.GetAsync($"/api/households/{pair.HouseholdId}", TestContext.Current.CancellationToken)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await pair.PartnerClient.GetAsync($"/api/accounts/{ours}", TestContext.Current.CancellationToken)).StatusCode);
        Assert.Equal("personal", (await pair.PartnerClient.GetFromJsonAsync<AccountDto>($"/api/accounts/{theirs}", TestContext.Current.CancellationToken))!.Scope);
        Assert.Equal(HttpStatusCode.NotFound, (await Client.GetAsync($"/api/accounts/{theirs}", TestContext.Current.CancellationToken)).StatusCode);
        var household = await Client.GetFromJsonAsync<HouseholdDto>($"/api/households/{pair.HouseholdId}", TestContext.Current.CancellationToken);
        Assert.DoesNotContain(household!.Members, m => m.UserId == pair.Partner.Id);
        var audit = await Client.GetFromJsonAsync<AuditPageDto>($"/api/households/{pair.HouseholdId}/audit", TestContext.Current.CancellationToken);
        var removed = Assert.Single(audit!.Items, e => e.Action == "memberRemoved");
        Assert.Equal(pair.Partner.Id, removed.ActorUserId);
        Assert.Equal(pair.Partner.Id, removed.EntityId);
    }

    [Fact]
    public async Task The_only_owner_cannot_leave_but_one_of_two_owners_can()
    {
        var member = await CreateUserAsync();
        var household = await CreateHouseholdAsync(member);
        using var memberClient = await LoginAsync(member);

        await AssertProblemAsync(
            await Client.PostAsync($"/api/households/{household}/leave", null, TestContext.Current.CancellationToken),
            HttpStatusCode.BadRequest,
            "household.lastOwner");

        (await Client.PutAsJsonAsync($"/api/households/{household}/members/{member.Id}", new { role = "owner" }, TestContext.Current.CancellationToken))
            .EnsureSuccessStatusCode();
        var left = await Client.PostAsync($"/api/households/{household}/leave", null, TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.NoContent, left.StatusCode);
        var remaining = await memberClient.GetFromJsonAsync<HouseholdDto>($"/api/households/{household}", TestContext.Current.CancellationToken);
        Assert.Equal("owner", Assert.Single(remaining!.Members).Role);
    }

    [Fact]
    public async Task Leaving_a_household_one_is_not_in_answers_not_found()
    {
        var household = await Seed.HouseholdAsync(Client);
        using var outsider = await CreateUserClientAsync();

        await AssertProblemAsync(
            await outsider.PostAsync($"/api/households/{household}/leave", null, TestContext.Current.CancellationToken),
            HttpStatusCode.NotFound,
            "resource.notFound");
    }

    private static string InvitationsUrl(Guid household) => $"/api/households/{household}/invitations";

    private static async Task<List<ReceivedDto>> ReceivedAsync(HttpClient client) =>
        (await client.GetFromJsonAsync<List<ReceivedDto>>("/api/households/invitations", TestContext.Current.CancellationToken))!;

    private sealed record MemberDto(Guid UserId, string Email, string Role);

    private sealed record InvitationDto(Guid Id, string Email, string Role);

    private sealed record HouseholdDto(Guid Id, string Name, string MyRole, List<MemberDto> Members, List<InvitationDto> Invitations);

    private sealed record ReceivedDto(Guid Id, Guid HouseholdId, string HouseholdName, string InvitedBy, string Role);

    private sealed record AuditEventDto(Guid ActorUserId, string Action, Guid? EntityId);

    private sealed record AuditPageDto(List<AuditEventDto> Items);
}
