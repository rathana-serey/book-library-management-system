package com.library.management.dto.response;

public class UserSummaryResponse {

    private long totalUsers;
    private long admins;
    private long librarians;
    private long members;
    private long activeLibrarians;
    private long inactiveLibrarians;

    public long getTotalUsers() {
        return totalUsers;
    }

    public void setTotalUsers(long totalUsers) {
        this.totalUsers = totalUsers;
    }

    public long getAdmins() {
        return admins;
    }

    public void setAdmins(long admins) {
        this.admins = admins;
    }

    public long getLibrarians() {
        return librarians;
    }

    public void setLibrarians(long librarians) {
        this.librarians = librarians;
    }

    public long getMembers() {
        return members;
    }

    public void setMembers(long members) {
        this.members = members;
    }

    public long getActiveLibrarians() { return activeLibrarians; }
    public void setActiveLibrarians(long activeLibrarians) {
        this.activeLibrarians = activeLibrarians;
    }
    public long getInactiveLibrarians() { return inactiveLibrarians; }
    public void setInactiveLibrarians(long inactiveLibrarians) {
        this.inactiveLibrarians = inactiveLibrarians;
    }
}
